import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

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
const credential = {user:'qa',token:'fixture-token'};
const probe = (base: string, job = 'UAT 測試') => post('/api/last-build', { base, job, probe: true, credential });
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

it('uses request credentials and does not persist a probed address or credentials on the host', async () => {
  const snapshot = await session();
  const before = jenkinsFetch.mock.calls.length;
  expect((await post('/api/last-build',{base:localBase,job:'UAT'})).status).toBe(401);
  expect((await probe(newBase,'https://other.example.test/job/UAT')).status).toBe(400);
  expect((await probe('https://uat.example.local/')).status).toBe(400);
  expect(jenkinsFetch.mock.calls).toHaveLength(before);
  jenkinsFetch.mockResolvedValueOnce(build());
  const result = await probe(localBase);
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({ ok:true, number:27, result:'FAILURE' });
  expect(jenkinsFetch).toHaveBeenLastCalledWith(new URL('UAT%20%E6%B8%AC%E8%A9%A6/lastBuild/api/json?tree=number,result',localBase).href,
    expect.objectContaining({ method:'GET', headers:expect.objectContaining({
      Authorization:'Basic '+Buffer.from(credential.user+':'+credential.token).toString('base64')
    }) }));
  jenkinsFetch.mockResolvedValueOnce(new Response(null,{status:401}));
  expect((await probe(newBase)).status).toBe(401);
  jenkinsFetch.mockResolvedValueOnce(build(null));
  expect(await (await probe(newBase)).json()).toMatchObject({ok:false});
  expect((await session()).jenkinsBase).toBe(snapshot.jenkinsBase);
  expect(fs.existsSync(file)).toBe(false);
  for (const route of ['/api/cred','/api/settings/sit-jenkins','/api/settings/release-trm']) {
    expect((await post(route,credential)).status).toBe(404);
  }
});

it('keeps existing environment settings separate from Jenkins requests', async () => {
  const noCalls = jenkinsFetch.mock.calls.length;
  const first = { url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN' };
  const second = { url: '', wlL: '', vnL: '', wlS: 'other independent', vnS: '' };
  for (const [name, settings] of Object.entries({ 'CN Farm1': first, 'VN Farm1': second })) {
    expect(await (await post('/api/settings/environment', { name, ...settings })).json()).toMatchObject({ ok: true });
  }
  expect(await session()).toMatchObject({
    environmentSettings: { 'CN Farm1': first, 'VN Farm1': second }
  });
  expect(jenkinsFetch.mock.calls).toHaveLength(noCalls);

  const contents = fs.readFileSync(file,'utf8');
  jenkinsFetch.mockResolvedValueOnce(build());
  expect((await probe(localBase)).status).toBe(200);
  expect(fs.readFileSync(file,'utf8')).toBe(contents);
});

it('uses the supplied SIT base and account per request without changing UAT or saving the token', async () => {
  const base = 'https://sit.example.test/job/team/job/';
  const route = '/api/release-trm/sit-builds';
  const before = jenkinsFetch.mock.calls.length, disk = fs.readFileSync(file,'utf8');
  const sit = { user: 'sit.reader', token: 'fixture-sit-token' };
  const lookup = {base, jobs:['SIT Orders','SIT Orders','SIT Missing','https://elsewhere.example.test/']};
  expect((await post(route,lookup)).status).toBe(400);
  expect((await post(route,{...lookup,credential:{...sit,token:''}})).status).toBe(400);
  expect(jenkinsFetch.mock.calls).toHaveLength(before);
  jenkinsFetch.mockResolvedValueOnce(build(105)).mockResolvedValueOnce(new Response(null,{status:404}));
  const result = await (await post(route,{...lookup,credential:sit})).json();
  expect(result.builds).toEqual([{job:'SIT Orders',number:105},{job:'SIT Missing',error:expect.stringMatching(/404/)},
    {job:'https://elsewhere.example.test/',error:expect.any(String)}]);
  expect(jenkinsFetch.mock.calls).toHaveLength(before+2);
  for (const [url,init] of jenkinsFetch.mock.calls.slice(before)) {
    expect(String(url).startsWith(base+'SIT%20')).toBe(true);
    expect(init).toMatchObject({method:'GET',headers:{Authorization:'Basic '+Buffer.from(sit.user+':'+sit.token).toString('base64')}});
  }
  expect(fs.readFileSync(file,'utf8')).toBe(disk);
  expect(JSON.stringify([await session(),result])).not.toContain(sit.token);
});
