import http from 'node:http';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as vpn from '../../src/server/openvpn.js';

describe('OpenVPN address selection', () => {
  const entry = { IPAddress: '10.8.0.11', PrefixLength: 24 };
  it('accepts a single usable address and refuses ambiguous, local and disconnected configurations', () => {
    expect(vpn.selectNetwork(JSON.stringify(entry))).toEqual({address:'10.8.0.11', prefix:24});
    for (const found of [[], [entry, {...entry, IPAddress:'10.8.0.12'}], {...entry, PrefixLength:0},
      {...entry, PrefixLength:32}, ...['127.0.0.1','0.0.0.0','169.254.1.2','::1','host'].map(IPAddress => ({...entry, IPAddress}))]) {
      expect(() => vpn.selectNetwork(JSON.stringify(found))).toThrow();
    }
    expect(() => vpn.selectNetwork('')).toThrow();
  });
});

const respond = (host: string, peer: string) => {
  const handle = vi.fn();
  const req = {
    method: 'GET', url: '/', headers: { host, 'x-forwarded-for':'10.8.4.3' },
    socket: { localPort:4173, localAddress:'10.8.4.2', remoteAddress:peer }
  };
  const res = { setHeader:vi.fn(), writeHead:vi.fn().mockReturnThis(), end:vi.fn() };
  vpn.vpnListener({address:'10.8.4.2', prefix:21}, 'fixture', handle)(
    req as unknown as http.IncomingMessage, res as unknown as http.ServerResponse);
  expect(handle).not.toHaveBeenCalled();
  return res.writeHead.mock.calls[0][0];
};
it('checks the real socket subnet and Host before offering authentication', () => {
  expect(respond('10.8.4.2:4173','10.8.7.12')).toBe(401);
  expect(respond('10.8.4.2:4173','10.8.8.12')).toBe(403);
  expect(respond('10.8.4.2:4173','192.168.1.9')).toBe(403);
  expect(respond('127.0.0.1:4173','10.8.4.3')).toBe(403);
});

vi.mock('../../src/server/jiraCredentials.js', () => ({ hasJiraToken: () => true }));
vi.mock('../../src/server/seed.js', () => ({ loadOfficialHosts: () => ({ jenkinsBase:'host-only' }) }));
vi.mock('../../src/server/settings.js', () => ({ loadSettings: () => ({sitAccount:{user:'host-only', encrypted:'private'}}) }));
vi.mock('../../src/server/paths.js', () => ({ tplDir: () => '/host-only/templates' }));
vi.mock('../../src/server/templates.js', () => ({
  loadLibrary: () => ({ lastTplId:'t1', revision:'current', tpls:[{id:'t1',folder:'/host-only/templates/example'}] }),
  saveLibrary: vi.fn((body) => body)
}));
vi.mock('../../src/server/versionHistory.js', () => ({
  HistoryError: class extends Error {},
  listHistory: () => ({directory:'/host-only', files:[]}),
  openHistory: () => ({path:'/host-only/test.gedrel',doc:{fileName:'test.gedrel'}}),
  saveHistory: () => ({path:'/host-only/test.gedrel',bak:'/host-only/private.bak'})
}));

describe('separate local and authenticated sharing listeners', () => {
  let local: http.Server, guest: http.Server;
  let home: string, remote: string, csrf: string, localCsrf: string;
  const basic = (secret: string) => 'Basic ' + Buffer.from('ged:' + secret).toString('base64');
  const password = randomBytes(16).toString('base64url');
  const authorization = basic(password);
  const url = (server: http.Server) => 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const get = (route: string) => fetch(remote + route, {headers:{authorization}});
  const post = (route: string, body = {}, token = csrf) => fetch(remote + route, {
    method:'POST', headers:{authorization,'x-csrf':token,origin:remote}, body:JSON.stringify(body)
  });
  beforeAll(async () => {
    vi.stubEnv('GED_NO_BROWSER','1');
    const create = http.createServer;
    vi.spyOn(http, 'createServer').mockImplementationOnce(((...args: Parameters<typeof create>) => {
      local = create(...args);
      const listen = local.listen.bind(local);
      vi.spyOn(local,'listen').mockImplementation(() => listen(0,'127.0.0.1'));
      return local;
    }) as typeof create);
    vi.spyOn(vpn,'startOpenVpn').mockImplementation(async (_, handle) => {
      guest = create(vpn.vpnListener({address:'127.0.0.1',prefix:8},password,handle));
      guest.listen(0,'127.0.0.1');
    });
    process.argv.push('--openvpn');
    try {
      await import('../../src/server/index.js');
      if (!local.listening) await once(local,'listening');
      if (!guest.listening) await once(guest,'listening');
    } finally { process.argv.pop(); }
    home = url(local);
    remote = url(guest);
    const session = await (await fetch(home + '/api/session')).json();
    expect(session).not.toHaveProperty('credUser');
    expect(session).not.toHaveProperty('sitJenkins');
    expect(session).not.toHaveProperty('credSet');
    localCsrf = session.csrf;
    csrf = (await (await get('/api/session')).json()).csrf;
  });
  afterAll(async () => {
    for (const server of [local,guest]) {
      if (!server) continue;
      server.closeAllConnections();
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
  it('protects pages, assets, the session and stored data including requests with a previous password', async () => {
    for (const path of ['/', '/index.html','/assets/ged-mark.svg','/api/session','/api/history']) {
      const challenge = await fetch(remote + path);
      expect(challenge.status).toBe(401);
      expect(challenge.headers.get('www-authenticate')).toContain('Basic');
      expect((await fetch(remote + path, {headers:{authorization:basic('invalid')}})).status).toBe(401);
      const success = await get(path);
      expect(success.status).toBe(200);
      expect(success.headers.get('x-robots-tag')).toContain('noindex');
      await success.text();
    }
  });
  it('does not share account data, machine paths, CSRF tokens or cross-origin access', async () => {
    const session = await (await get('/api/session')).json();
    expect(session).toMatchObject({shared:true, live:false, templateFiles:true, jiraDraftTemplates:true});
    expect(JSON.stringify(session)).not.toMatch(/host-only|private|credUser|jiraTokenSet|jiraDeploymentProdBuilds|sitJenkins|officialHosts/);
    expect(csrf).toBeTruthy();
    expect(csrf).not.toBe(localCsrf);
    for (const wrong of ['',localCsrf]) expect((await post('/api/open',{},wrong)).status).toBe(403);
    expect((await fetch(home + '/api/open',{method:'POST',headers:{'x-csrf':csrf}})).status).toBe(403);
    for (const [base,origin] of [[home,remote],[remote,home]]) {
      expect((await fetch(base + '/api/session',{headers:{authorization,origin}})).status).toBe(403);
    }
  });
  it('permits only shared file and template operations, with a required current revision', async () => {
    expect(await (await get('/api/history')).json()).toEqual({directory:'version history',files:[]});
    expect(await (await post('/api/open')).json()).toEqual({path:'test.gedrel',doc:{fileName:'test.gedrel'}});
    expect(await (await post('/api/save')).json()).toEqual({path:'test.gedrel'});
    expect((await post('/api/templates/load',{id:'t1'})).status).toBe(200);
    const tpls = [{id:'t1',folder:'untrusted',rt:[],su:[],envs:[]}];
    expect((await post('/api/templates',{tpls})).status).toBe(409);
    expect((await post('/api/templates',{tpls,expectedRevision:'old'})).status).toBe(409);
    expect((await post('/api/templates',{tpls:[],expectedRevision:'current'})).status).toBe(400);
    expect((await post('/api/templates',{tpls:[{...tpls[0],id:'t2'}],expectedRevision:'current'})).status).toBe(403);
    const result = await post('/api/templates',{tpls,expectedRevision:'current'});
    expect((await result.json()).tpls[0].folder).toBe('example');
  });
  it('blocks host capabilities and unlisted files even with valid credentials and CSRF', async () => {
    for (const route of ['cred','settings/jira-token','settings/release-trm','settings/environment','settings/sit-jenkins',
      'release-trm/sit-builds','last-build','sit-version','push','import','jira/release-trm','jira/deployment/create',
      'jira/deployment/update','jira/deployment/links','jira/deployment/progress','jira/deployment/prod-builds','open-folder','new-route']) {
      expect((await post('/api/' + route)).status, route).toBe(403);
    }
    expect((await get('/assets/google-sheet-default.local.json')).status).toBe(403);
    expect((await get('/api/save')).status).toBe(403);
  });
});
