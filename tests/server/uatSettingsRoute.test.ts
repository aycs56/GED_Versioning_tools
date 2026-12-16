import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

vi.mock('../../src/server/credentials.js', () => ({
  credStatus: () => ({ set: true }), readCred: () => ({ user: 'qa', token: 'fixture-token' }),
  clearCred: vi.fn(), saveCred: vi.fn()
}));
vi.mock('../../src/server/seed.js', () => ({
  loadOfficialHosts: () => ({ jenkinsBase: 'https://seed.example.test/job/', envAp: {}, rewrite: [] })
}));
vi.mock('../../src/server/templates.js', () => ({ loadLibrary: () => ({}) }));
vi.mock('../../src/server/paths.js', () => ({ appDataDir: () => tmp, tplDir: () => tmp }));

const request = globalThis.fetch;
const jenkinsFetch = vi.fn<typeof fetch>();
const localBase = 'https://uat.example.test/jenkins/job/team/job/';
const newBase = 'https://uat-new.example.test/';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-uat-settings-'));
const file = path.join(tmp, 'settings.json');
let server: http.Server, app: string, csrf: string;

const session = async () => (await request(app + '/api/session')).json();
const post = (pathname: string, body: object) => request(app + pathname, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf }, body: JSON.stringify(body)
});
const probe = (base: string, job = 'UAT 測試') => post('/api/last-build', { base, job, saveBase: true });
const build = (number: number | null = 27) => new Response(JSON.stringify({ number, result: 'FAILURE' }), {
  headers: { 'Content-Type': 'application/json' }
});

beforeAll(async () => {
  vi.stubEnv('GED_NO_BROWSER', '1');
  const create = http.createServer;
  vi.spyOn(http, 'createServer').mockImplementation(((...args: Parameters<typeof http.createServer>) => {
    server = create(...args);
    const listen = server.listen.bind(server);
    vi.spyOn(server, 'listen').mockImplementation(() => listen(0, '127.0.0.1'));
    return server;
  }) as typeof http.createServer);
  vi.stubGlobal('fetch', jenkinsFetch);
  await import('../../src/server/index.js');
  if (!server.listening) await once(server, 'listening');
  app = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  csrf = (await session()).csrf;
});

afterAll(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks();
  if (fs.existsSync(file)) fs.unlinkSync(file);
  fs.rmdirSync(tmp);
});

it('ignores the seed base and persists only a base proven by an explicit successful lookup', async () => {
  const initial = await session();
  expect(initial.jenkinsBase).toBe('');
  expect(fs.existsSync(file)).toBe(false);

  jenkinsFetch.mockResolvedValueOnce(build());
  const first = await probe(`  ${localBase}  `);
  expect(first.status).toBe(200);
  expect(await first.json()).toMatchObject({ ok: true, number: 27, result: 'FAILURE', jenkinsBase: localBase });
  expect(jenkinsFetch).toHaveBeenLastCalledWith('https://uat.example.test/jenkins/job/team/job/UAT%20%E6%B8%AC%E8%A9%A6/lastBuild/api/json?tree=number,result', expect.objectContaining({ method: 'GET' }));
  expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ jenkinsBase: localBase });
  expect((await session()).jenkinsBase).toBe(localBase);

  jenkinsFetch.mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await probe(newBase)).status).toBe(401);
  jenkinsFetch.mockResolvedValueOnce(build(null));
  expect(await (await probe(newBase)).json()).toMatchObject({ ok: false });
  jenkinsFetch.mockResolvedValueOnce(build());
  const ordinary = await post('/api/last-build', { base: newBase, job: 'UAT other' });
  expect(await ordinary.json()).toMatchObject({ ok: true, number: 27 });
  expect((await post('/api/settings', { jenkinsBase: newBase })).status).toBe(404);
  expect((await session()).jenkinsBase).toBe(localBase);

  const outboundCalls = jenkinsFetch.mock.calls.length;
  expect((await probe(newBase, 'https://other.example.test/job/UAT')).status).toBe(400);
  expect((await probe('https://jenkins-uat.example.local/job/')).status).toBe(400);
  expect(jenkinsFetch.mock.calls).toHaveLength(outboundCalls);

  const rename = vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => { throw new Error('simulated write failure'); });
  try {
    jenkinsFetch.mockResolvedValueOnce(build());
    const unavailable = await probe(newBase);
    expect(unavailable.status).toBe(500);
    expect(await unavailable.json()).toMatchObject({ ok: false });
    expect((await session()).jenkinsBase).toBe(localBase);
    expect(fs.readdirSync(tmp)).toEqual(['settings.json']);
  } finally {
    rename.mockRestore();
  }

  jenkinsFetch.mockResolvedValueOnce(build(28));
  const updated = await probe(newBase);
  expect(await updated.json()).toMatchObject({ ok: true, number: 28, jenkinsBase: newBase });
  expect(jenkinsFetch).toHaveBeenLastCalledWith('https://uat-new.example.test/job/UAT%20%E6%B8%AC%E8%A9%A6/lastBuild/api/json?tree=number,result', expect.objectContaining({ method: 'GET' }));
  expect((await session()).jenkinsBase).toBe(newBase);
});

it('saves separate release URLs and complete settings per environment without losing the UAT base', async () => {
  const previous = (await session()).jenkinsBase;
  const release = { dev: 'https://dev.example.test/', sit: 'https://sit.example.test/job/team/job/' };
  const noCalls = jenkinsFetch.mock.calls.length;
  expect((await post('/api/settings/release-trm', { ...release, sit: 'invalid' })).status).toBe(400);
  expect(await (await post('/api/settings/release-trm', release)).json()).toEqual(release);
  const first = { url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN' };
  const second = { url: '', wlL: '', vnL: '', wlS: 'other independent', vnS: '' };
  for (const [name, settings] of Object.entries({ 'CN Farm1': first, 'VN Farm1': second })) {
    expect(await (await post('/api/settings/environment', { name, ...settings })).json()).toMatchObject({ ok: true });
  }
  expect(await session()).toMatchObject({
    jenkinsBase: previous, releaseTrmJenkins: release, environmentSettings: { 'CN Farm1': first, 'VN Farm1': second }
  });
  expect(jenkinsFetch.mock.calls).toHaveLength(noCalls);

  jenkinsFetch.mockResolvedValueOnce(build());
  expect((await probe(localBase)).status).toBe(200);
  expect(await session()).toMatchObject({
    jenkinsBase: localBase, releaseTrmJenkins: release, environmentSettings: { 'CN Farm1': first, 'VN Farm1': second }
  });
});

it('uses the saved SIT URL and SIT account for both job checks, independent of UAT', async () => {
  const uat = (await session()).jenkinsBase;
  const sit = 'https://sit.example.test/job/team/job/';
  const token = 'fixture-sit-secret';
  const save = '/api/settings/sit-jenkins', read = '/api/release-trm/sit-builds';
  try {
    const before = jenkinsFetch.mock.calls.length;
    expect((await post(read, { base: sit, jobs: ['SIT Orders'] })).status).toBe(400);
    expect((await post(save, { base: sit, user: 'sit.reader', token: '' })).status).toBe(400);
    expect(await (await post(save, { base: sit, user: 'sit.reader', token })).json())
      .toEqual({ base: sit, user: 'sit.reader', set: true });
    expect(await session()).toMatchObject({ sitJenkins: { base: sit, set: true }, releaseTrmJenkins: { sit }, jenkinsBase: uat });
    expect(JSON.stringify(await session())).not.toContain(token);
    expect(fs.readFileSync(file, 'utf8')).not.toContain(token);
    expect((await post('/api/settings/release-trm', { dev: sit, sit: newBase })).status).toBe(409);
    expect((await post(read, { base: newBase, jobs: ['SIT Orders'] })).status).toBe(409);
    expect(jenkinsFetch.mock.calls).toHaveLength(before);
    jenkinsFetch.mockResolvedValueOnce(build(105)).mockResolvedValueOnce(new Response(null, { status: 404 }));
    const body = await (await post(read, { base: sit, jobs: ['SIT Orders', 'SIT Orders', 'SIT Missing', 'https://elsewhere.example.test/'] })).json();
    expect(body.builds).toEqual([{ job: 'SIT Orders', number: 105 }, { job: 'SIT Missing', error: expect.stringMatching(/404/) },
      { job: 'https://elsewhere.example.test/', error: expect.any(String) }]);
    expect(jenkinsFetch.mock.calls).toHaveLength(before + 2);
    for (const [url, init] of jenkinsFetch.mock.calls.slice(before)) {
      expect(String(url)).toMatch(/^https:\/\/sit\.example\.test\/job\/team\/job\/SIT%20(Orders|Missing)\/lastBuild\/api\/json/);
      expect(init).toMatchObject({ method: 'GET', headers: { Authorization: 'Basic ' + Buffer.from('sit.reader:' + token).toString('base64') } });
    }
    expect(await (await post('/api/settings/release-trm', { dev: localBase })).json()).toEqual({ dev: localBase, sit });
  } finally {
    const cleared = await (await post(save, { clear: true })).json();
    expect(cleared).toEqual({ set: false, base: 'https://dev-jenkins01.tc168.cloud/', user: '' });
    expect(await session()).toMatchObject({ jenkinsBase: uat, credSet: true, releaseTrmJenkins: { sit: cleared.base } });
    expect((await post(read, { base: sit, jobs: ['SIT Orders'] })).status).toBe(400);
  }
});
