import http from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/server/credentials.js', () => ({ credStatus: () => ({ set: true }), readCred: () => ({ user: 'qa', token: 'test-token' }), clearCred: vi.fn(), saveCred: vi.fn() }));
vi.mock('../../src/server/seed.js', () => ({ loadOfficialHosts: () => null }));
vi.mock('../../src/server/settings.js', () => ({ loadSettings: () => ({}), saveSettings: vi.fn() }));
vi.mock('../../src/server/templates.js', () => ({ loadLibrary: () => ({}), saveLibrary: vi.fn(), isUnderTplDir: vi.fn() }));
const request = globalThis.fetch, jenkinsFetch = vi.fn<typeof fetch>();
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
  vi.stubGlobal('fetch', jenkinsFetch);
  await import('../../src/server/index.js');
  if (!server.listening) await once(server, 'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const session = await (await request(base + '/api/session')).json();
  csrf = session.csrf;
  expect(session.sitVersionCheck).toBe(true);
  expect(session.sitVersionCheckVersion).toBe(4);
});
afterAll(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks();
});
const post = (csrfValue = csrf) => request(base + '/api/sit-version', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrfValue }, body: JSON.stringify({ url: 'https://jenkins.example.test/job/UAT' }) });

describe('SIT version check HTTP route', () => {
  it('requires CSRF before reading Jenkins', async () => {
    expect((await post('wrong')).status).toBe(403);
    expect(jenkinsFetch).not.toHaveBeenCalled();
  });
  it('returns parsed console version, not raw logs', async () => {
    jenkinsFetch.mockResolvedValueOnce(new Response('{"number":30}', { headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response('private-console-canary\n[description-setter] Description set: SIT Service : 【 15 】', { headers: { 'Content-Type': 'text/plain' } }));
    const res = await post();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, buildNumber: 30, sitVersion: 15 });
    expect(JSON.stringify(body)).not.toMatch(/private-console-canary|test-token/);
  });
  it('keeps the UAT build number separate from the tagged SIT version', async () => {
    jenkinsFetch.mockResolvedValueOnce(Response.json({ number: 18 }))
      .mockResolvedValueOnce(new Response('[description-setter] Description set: [sit] 128\nFinished: SUCCESS'));
    const res = await post();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, buildNumber: 18, sitVersion: 128 });
  });
  it.each([
    ['SIT ICS Server Deployment : 17', 8, 17],
    ['SIT - CBS Server Deployment : 105', 41, 105],
  ] as const)('returns the deployed SIT version from %s separately from the UAT build', async (description, buildNumber, sitVersion) => {
    jenkinsFetch.mockResolvedValueOnce(Response.json({ number: buildNumber }))
      .mockResolvedValueOnce(new Response('[description-setter] Description set: ' + description + '\nFinished: SUCCESS'));
    const res = await post();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, buildNumber, sitVersion });
  });
  it('returns a readable absent-version error', async () => {
    jenkinsFetch.mockResolvedValueOnce(new Response('{"number":30}', { headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response('Finished: SUCCESS', { headers: { 'Content-Type': 'text/plain' } }));
    const res = await post();
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ ok: false, buildNumber: 30 });
  });
});
