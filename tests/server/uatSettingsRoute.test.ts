import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';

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

afterEach(() => { jenkinsFetch.mockReset(); });

afterAll(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks();
  if (fs.existsSync(file)) fs.unlinkSync(file);
  fs.rmdirSync(tmp);
});

it('uses request credentials and does not persist a probed address or credentials on the host', async () => {
  const snapshot = await session();
  expect(snapshot.folderUat).toBe(true);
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

const paired = 'Central-Upload/RGS GAC UI Upload;Central/RGS GAC UI Deployment';
const uploadPath = '/job/Central-Upload/job/RGS%20GAC%20UI%20Upload';
const deployPath = '/job/Central/job/RGS%20GAC%20UI%20Deployment';

it('reads both folder jobs for the UAT probe and uses only Upload history when filling G and H', async () => {
  const start = jenkinsFetch.mock.calls.length;
  jenkinsFetch.mockResolvedValueOnce(build(12)).mockResolvedValueOnce(build(3));
  const probeResult = await (await probe(newBase, paired)).json();
  expect(probeResult).toMatchObject({ok:true,number:12,deploymentNumber:3});
  expect(probeResult.msg).toContain('12;3');
  const current = () => post('/api/last-build',{base:newBase,job:paired,previous:true,credential});
  jenkinsFetch.mockResolvedValueOnce(Response.json({builds:[{number:12},{number:9}]})).mockResolvedValueOnce(build(3));
  expect(await (await current()).json()).toMatchObject({ok:true,number:12,deploymentNumber:3,previousNumber:9});
  expect(jenkinsFetch.mock.calls.slice(start).map(([url,init])=>[init?.method,new URL(String(url)).pathname])).toEqual([
    ['GET',uploadPath+'/lastBuild/api/json'], ['GET',deployPath+'/lastBuild/api/json'],
    ['GET',uploadPath+'/api/json'], ['GET',deployPath+'/lastBuild/api/json']
  ]);
  jenkinsFetch.mockResolvedValueOnce(Response.json({builds:[{number:1}]})).mockResolvedValueOnce(build(19));
  const only = await (await current()).json();
  expect(only).toMatchObject({ok:true,number:1,deploymentNumber:19});
  expect(only.previousNumber).toBeUndefined();
  jenkinsFetch.mockResolvedValueOnce(build(12)).mockResolvedValueOnce(new Response(null,{status:404}));
  expect(await (await probe(newBase,paired)).json()).toMatchObject({ok:false,msg:expect.stringContaining('Deployment')});
});

it('keeps the base prefix, nested folders and spaces, and rejects incomplete pairs before any call', async () => {
  jenkinsFetch.mockResolvedValueOnce(build(4));
  expect(await (await probe(localBase,'Apps/GME/GME  Service Upload')).json()).toMatchObject({ok:true,number:4});
  expect(String(jenkinsFetch.mock.lastCall?.[0])).toContain(localBase+'Apps/job/GME/job/GME%20%20Service%20Upload/');
  const before = jenkinsFetch.mock.calls.length;
  for (const job of ['A/B;', 'A/B;C/D;E/F', '/A/B', 'GME/../X', 'A/B;https://other.test/foo', 'A//B','A/B;C']) {
    expect((await probe(newBase,job)).status).toBe(400);
  }
  expect(jenkinsFetch.mock.calls).toHaveLength(before);
});

it('routes only folder pushes through the two-stage contract, keeping legacy parameters separate', async () => {
  const queued = (id:number) => new Response(null,{status:201,headers:{Location:'/queue/item/'+id+'/'}});
  const submit = (id:number, n:number, previous:number) => jenkinsFetch
    .mockResolvedValueOnce(Response.json({crumbRequestField:'Jenkins-Crumb',crumb:'test'}))
    .mockResolvedValueOnce(queued(id))
    .mockResolvedValueOnce(Response.json({executable:{number:n}}))
    .mockResolvedValueOnce(Response.json({number:n,queueId:id,building:false,result:'SUCCESS',previousBuild:{number:previous}}));
  submit(80,12,9);
  submit(81,3,2);
  const input = {credential,base:newBase,job:paired,buildNumber:'54',sitJob:'SIT/RGS  UI',simulate:'live'};
  const result = await (await post('/api/push',input)).json();
  expect(result).toMatchObject({ok:true,newBuild:12,deploymentNumber:3,rollback:9});
  expect(String(jenkinsFetch.mock.lastCall?.[0])).not.toContain('previousBuild');
  expect(JSON.stringify(result)).not.toContain(credential.token);
  submit(82,24,19);
  const single = await (await post('/api/push',{...input,job:'GME/GME Service Upload'})).json();
  expect(single).toMatchObject({ok:true,newBuild:24,rollback:19});
  expect(single.deploymentNumber).toBeUndefined();
  jenkinsFetch.mockResolvedValueOnce(build(5)).mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(queued(83))
    .mockResolvedValueOnce(Response.json({executable:{number:6}}));
  const regular = await post('/api/push',{credential,url:newBase+'job/Legacy',buildNumber:'77',listFile:'a.lst',simulate:'live'});
  expect(await regular.json()).toMatchObject({ok:true,newBuild:6,rollback:5});
  expect(jenkinsFetch.mock.calls.filter(([,init])=>init?.method==='POST').map(([url,init])=>[
    new URL(String(url)).pathname, Object.fromEntries(new URLSearchParams(String(init?.body)))
  ])).toEqual([
    [uploadPath+'/buildWithParameters',{SIT_JOB_NAME:'SIT/RGS  UI',SIT_BUILD_NUMBER:'54'}],
    [deployPath+'/buildWithParameters',{UPLOAD_JOB_NAME:'Central-Upload/RGS GAC UI Upload',CI_BUILD_NUMBER:'12'}],
    ['/job/GME/job/GME%20Service%20Upload/buildWithParameters',{SIT_JOB_NAME:'SIT/RGS  UI',SIT_BUILD_NUMBER:'54'}],
    ['/job/Legacy/buildWithParameters',{BUILD_NUMBER:'77',LIST_FILE:'a.lst'}]
  ]);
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
