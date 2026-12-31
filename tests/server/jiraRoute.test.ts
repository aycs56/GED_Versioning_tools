import http from 'node:http';
import https from 'node:https';
import { EventEmitter, once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const cred = vi.hoisted(() => ({ value:'' }));
vi.mock('../../src/server/jiraCredentials.js', () => ({
  hasJiraToken: () => !!cred.value, readJiraToken: () => cred.value,
  saveJiraToken: (value: string) => { cred.value = value; }, clearJiraToken: () => { cred.value = ''; }
}));
vi.mock('../../src/server/credentials.js', () => ({ credStatus: () => ({ set:false }) }));
vi.mock('../../src/server/templates.js', () => ({ loadLibrary: () => ({}) }));
vi.mock('../../src/server/seed.js', () => ({ loadOfficialHosts: () => null }));
vi.mock('../../src/server/settings.js', () => ({ loadSettings: () => ({}) }));
vi.mock('../../src/server/paths.js', () => ({ tplDir: () => '' }));

let server: http.Server, base: string, csrf: string;
beforeAll(async () => {
  vi.stubEnv('GED_NO_BROWSER', '1');
  const create = http.createServer;
  vi.spyOn(http, 'createServer').mockImplementation(((...args: Parameters<typeof http.createServer>) => {
    server = create(...args);
    const listen = server.listen.bind(server);
    vi.spyOn(server, 'listen').mockImplementation(() => listen(0, '127.0.0.1'));
    return server;
  }) as typeof http.createServer);
  await import('../../src/server/index.js');
  if (!server.listening) await once(server, 'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  csrf = (await (await fetch(base + '/api/session')).json()).csrf;
});
afterAll(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
const post = (path: string, body: object, csrfValue = csrf) => fetch(base + path, {
  method:'POST', headers:{ 'Content-Type':'application/json', 'X-CSRF':csrfValue }, body:JSON.stringify(body)
});

it('protects every deployment write and uploads only the selected description via Jira REST', async () => {
  const root = '/api/jira/deployment/';
  for (const action of ['create','update','links','progress']) {
    expect((await post(root + action, {}, 'wrong')).status).toBe(403);
    expect(await (await post(root + action, {})).json()).toMatchObject({code:'JIRA_TOKEN_MISSING'});
  }
  cred.value='fixture';
  const sent: unknown[]=[];
  const request=vi.spyOn(https,'request').mockImplementation(((url: URL, options: https.RequestOptions, cb: (res: Readable)=>void) => {
    expect(url.pathname).toBe('/jira/rest/api/2/issue/TRM-38');
    expect(options.method).toBe('PUT');
    expect(options.headers).toMatchObject({Authorization:'Bearer fixture'});
    return Object.assign(new EventEmitter(),{end:(payload:string)=>{
      sent.push(JSON.parse(payload)); cb(Object.assign(Readable.from([]),{statusCode:204}));
    }});
  }) as typeof https.request);
  try {
    const res = await post(root+'update',{key:'TRM-38',description:'Two farms',sources:['TRM-7']});
    expect(await res.json()).toEqual({key:'TRM-38',url:'https://jira.tc-gaming.co/jira/browse/TRM-38'});
    expect(sent).toEqual([{fields:{description:'Two farms'}}]);
  } finally { cred.value='';request.mockRestore(); }
});

it('checks current PROD builds on the host without caching or disclosing the Jira description', async () => {
  const endpoint = '/api/jira/deployment/prod-builds';
  const session = await (await fetch(base + '/api/session')).json();
  expect(session.jiraDeploymentProdBuilds).toBe(true);
  const ticket = {key:'TRM-8'};
  expect((await post(endpoint,ticket,'wrong')).status).toBe(403);
  expect(await (await post(endpoint,ticket)).json()).toMatchObject({code:'JIRA_TOKEN_MISSING'});
  let build = '';
  const get = vi.spyOn(https,'get').mockImplementation(((url: URL, options: https.RequestOptions, cb: (res: Readable)=>void) => {
    expect(url.pathname+url.search).toBe('/jira/rest/api/2/issue/TRM-8?fields=description&expand=renderedFields');
    expect(options.headers).toMatchObject({Authorization:'Bearer fixture'});
    const issue = {key:'TRM-8', renderedFields:{description:'notes<div>Deployment Server-A Start</div><table><tr><th>SubSystem</th><th>PROD BUILD #</th></tr>'+
      '<tr><td>Deploy</td><td>'+build+'</td></tr></table>'}};
    cb(Object.assign(Readable.from([Buffer.from(JSON.stringify(issue))]),{statusCode:200}));
    return new EventEmitter();
  }) as typeof https.get);
  cred.value='fixture';
  try {
    const response = await post(endpoint,ticket);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({...ticket,checked:1,skipped:0,missing:['Deploy'],missingSections:['Server-A']});
    build='57';
    expect(await (await post(endpoint,ticket)).json()).toEqual({...ticket,checked:1,skipped:0,missing:[],missingSections:[]});
    expect(get).toHaveBeenCalledTimes(2);
  } finally { cred.value=''; get.mockRestore(); }
});

it('exposes the progress action and reads the TRM status using the stored token', async () => {
  const session = await (await fetch(base + '/api/session')).json();
  expect(session.jiraDeploymentProgress).toBe(true);
  const get = vi.spyOn(https,'get').mockImplementation(((url: URL, options: https.RequestOptions, callback: (res: Readable)=>void) => {
    expect(url.pathname+url.search).toBe('/jira/rest/api/2/issue/TRM-38?fields=status');
    expect(options.headers).toMatchObject({Authorization:'Bearer fixture'});
    const issue = {fields:{status:{name:'In Progress'}}};
    callback(Object.assign(Readable.from([Buffer.from(JSON.stringify(issue))]),{statusCode:200}));
    return new EventEmitter();
  }) as typeof https.get);
  cred.value='fixture';
  try {
    const res = await post('/api/jira/deployment/progress',{key:'TRM-38'});
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({key:'TRM-38',changed:false});
    expect(get).toHaveBeenCalledTimes(1);
  } finally { cred.value=''; get.mockRestore(); }
});

it('saves only through the protected settings route and reads the selected issue using the stored token', async () => {
  const settings = '/api/settings/jira-token', sync = '/api/jira/release-trm';
  const source = 'https://jira.tc-gaming.co/jira/browse/TRM-43706';
  const token = 'fixture-jira-pat';
  let remoteStatus = 200;
  const get = vi.spyOn(https, 'get').mockImplementation(((url: URL, options: https.RequestOptions, callback: (res: Readable) => void) => {
    expect(url.href).toBe('https://jira.tc-gaming.co/jira/rest/api/2/issue/TRM-43706?fields=description&expand=renderedFields');
    expect(options.headers).toMatchObject({ Authorization:'Bearer ' + token });
    const body = {fields:{description:'||DEV job|| ||Script List||SIT job|| ||\n|Build|10|N/A|Deploy|12|'}};
    callback(Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {statusCode:remoteStatus}));
    return new EventEmitter();
  }) as typeof https.get);
  expect((await post(settings, {token}, 'wrong')).status).toBe(403);
  expect((await post(settings, {token:'bad token'})).status).toBe(400);
  expect(await (await post(sync, {source})).json()).toMatchObject({code:'JIRA_TOKEN_MISSING'});
  expect(await (await post(sync, {source:'尚未輸入單號'})).json()).toMatchObject({code:'JIRA_TOKEN_MISSING'});
  expect(await (await post(settings, {token})).json()).toEqual({set:true});
  const session = await (await fetch(base + '/api/session')).json();
  expect(session.jiraTokenSet).toBe(true);
  expect(JSON.stringify(session)).not.toContain(token);
  expect((await post(sync, {source:'https://elsewhere.test/jira/browse/TRM-1'})).status).toBe(400);
  expect(get).not.toHaveBeenCalled();
  const data = await (await post(sync, {source})).json();
  expect(data).toMatchObject({key:'TRM-43706', rt:[
    {b:'DEV BUILD #', e:'SIT BUILD #'}, {a:'Build', b:'10', d:'Deploy', e:'12'}
  ]});
  remoteStatus = 401;
  expect((await post(sync, {source:'TRM-43706'})).status).toBe(401);
  remoteStatus = 302;
  expect((await post(sync, {source})).status).toBe(502);
  expect(get).toHaveBeenCalledTimes(3);
  expect(await (await post(settings, {clear:true})).json()).toEqual({set:false});
});
