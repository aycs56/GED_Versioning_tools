import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadDocument } from '../../src/domain/schema.js';
import { pushSaved } from '../../src/server/github.js';
import { saveLibrary } from '../../src/server/templates.js';
import { saveHistory } from '../../src/server/versionHistory.js';

let root: string;
const history = { kind: 'history', key: '測試 #1.gedrel' } as const;
const metadata = { private: true, full_name: 'test/saves', default_branch: 'backup' };
const fetchMock = vi.fn<typeof fetch>();
const current = (sha?: string) => fetchMock.mockResolvedValueOnce(Response.json(metadata))
  .mockResolvedValueOnce(sha ? Response.json({ type: 'file', sha }) : new Response(null, { status: 404 }));

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-github-'));
  vi.stubEnv('APPDATA', root);
  vi.stubEnv('GED_GITHUB_REPO', 'test/saves');
  vi.stubEnv('GED_GITHUB_TOKEN', 'fake-test-token');
  vi.stubGlobal('fetch', fetchMock.mockReset());
  saveHistory(root, history.key, loadDocument('{"schemaVersion":1,"jiraSrc":"QA-1"}'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fs.rmSync(root, { recursive: true, force: true });
});

it('creates only the selected saved work file after confirmation', async () => {
  current();
  const { confirmation } = await pushSaved(root, history);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  current().mockResolvedValueOnce(Response.json({ commit: { sha: 'done' } }));
  expect(await pushSaved(root, { ...history, confirmation })).toEqual({ commit: 'done' });
  const [url, options] = fetchMock.mock.calls[4];
  expect(url).toBe('https://api.github.com/repos/test/saves/contents/version%20history/' + encodeURIComponent(history.key));
  expect(options?.method).toBe('PUT');
  const body = JSON.parse(String(options?.body));
  expect(body.branch).toBe('backup');
  expect(body.sha).toBeUndefined();
  expect(Buffer.from(body.content, 'base64').toString()).toBe(fs.readFileSync(path.join(root,'version history',history.key),'utf8'));
});

it('updates a single template with the remote sha and omits its local path', async () => {
  saveLibrary({tpls: [{id:'t7', name:'範本', folder:'', note:'', updated:'2026-12-30', def:true, rt:[['QA']], su:[], envs:[]}]});
  const template = {kind:'template', key:'t7'} as const;
  current('v1');
  const { confirmation } = await pushSaved(root, template);
  current('v1').mockResolvedValueOnce(Response.json({ commit: { sha:'ok' } }));
  await pushSaved(root, { ...template, confirmation });
  const [url, options] = fetchMock.mock.calls[4];
  expect(url).toContain('/contents/templates/' + encodeURIComponent('範本') + '/template.json');
  const body = JSON.parse(String(options?.body));
  expect(body.sha).toBe('v1');
  const bundle = JSON.parse(Buffer.from(body.content, 'base64').toString());
  expect(bundle.rt).toEqual([['QA']]);
  expect(bundle.folder).toBeUndefined();
});

it('rejects a public destination, a changed remote or a changed local file before PUT', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({...metadata, private:false}));
  await expect(pushSaved(root, history)).rejects.toThrow('私人');
  current('a');
  const { confirmation } = await pushSaved(root, history);
  current('b');
  await expect(pushSaved(root, {...history, confirmation})).rejects.toThrow('變更');
  saveHistory(root, history.key, loadDocument('{"schemaVersion":1,"jiraSrc":"QA-2"}'), true);
  current('a');
  await expect(pushSaved(root, {...history, confirmation})).rejects.toThrow('變更');
  expect(fetchMock.mock.calls.every(([, options]) => options?.method === 'GET')).toBe(true);
});

it('blocks traversal and credentials before contacting GitHub', async () => {
  await expect(pushSaved(root, {...history, key:'../outside'})).rejects.toThrow();
  saveHistory(root, history.key, loadDocument('{"schemaVersion":1,"jiraSrc":"fake-test-token"}'), true);
  await expect(pushSaved(root, history)).rejects.toThrow('憑證');
  expect(fetchMock).not.toHaveBeenCalled();
});
