import http from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import ExcelJS from 'exceljs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/server/credentials.js', () => ({ credStatus: () => ({ set: false }), clearCred: vi.fn(), saveCred: vi.fn() }));
vi.mock('../../src/server/seed.js', () => ({ loadOfficialHosts: () => null }));
vi.mock('../../src/server/settings.js', () => ({ loadSettings: () => ({}), saveSettings: vi.fn() }));
vi.mock('../../src/server/templates.js', () => ({ loadLibrary: () => ({}), saveLibrary: vi.fn(), isUnderTplDir: vi.fn() }));
vi.mock('../../src/server/pickFile.js', () => ({ pickFile: vi.fn(() => { throw new Error('Unexpected file picker'); }) }));

const request = globalThis.fetch;
const googleFetch = vi.fn<typeof fetch>();
let server: http.Server, base: string, csrf: string, workbook: Uint8Array<ArrayBuffer>;

beforeAll(async () => {
  vi.stubEnv('GED_NO_BROWSER', '1');
  const create = http.createServer;
  vi.spyOn(http, 'createServer').mockImplementation(((...args: Parameters<typeof http.createServer>) => {
    server = create(...args);
    const listen = server.listen.bind(server);
    vi.spyOn(server, 'listen').mockImplementation(() => listen(0, '127.0.0.1'));
    return server;
  }) as typeof http.createServer);
  vi.stubGlobal('fetch', googleFetch);
  await import('../../src/server/index.js');
  if (!server.listening) await once(server, 'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const session = await (await request(base + '/api/session')).json();
  csrf = session.csrf;
  expect(session.googleSheetUrlImport).toBe(true);
  const wb = new ExcelJS.Workbook();
  const su = wb.addWorksheet('SIT_UAT');
  su.addRow([]);
  su.addRow(['', 'weblogic', 'release note/ TRM', 'SIT', 'SIT No.', 'UAT', 'UAT No.']);
  su.addRow(['', '', 'Service', 'SIT service', '', 'UAT service']);
  workbook = new Uint8Array(await wb.xlsx.writeBuffer());
});
afterAll(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks();
});

const post = (body: unknown) => request(base + '/api/import', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf }, body: JSON.stringify(body)
});

describe('Google Sheet import HTTP route', () => {
  it('returns the import report for a user URL and the existing template option', async () => {
    for (const body of [{ googleUrl: 'https://docs.google.com/spreadsheets/d/custom-sheet/edit#gid=4' }, { google: true }]) {
      googleFetch.mockResolvedValueOnce(new Response(workbook));
      const response = await post(body);
      expect(response.status).toBe(200);
      const report = await response.json();
      expect(report.ok).toBe(true);
      expect(report.su[0]).toMatchObject({ alias: 'Service', sit: 'SIT service', uat: 'UAT service' });
      expect(report.stats.su).toBe(1);
    }
    expect(googleFetch.mock.calls[0][0]).toBe('https://docs.google.com/spreadsheets/d/custom-sheet/export?format=xlsx');
    expect(googleFetch.mock.calls[1][0]).toMatch(/\/export\?format=xlsx$/);
  });

  it('rejects empty or invalid URLs without a network request or file picker', async () => {
    const calls = googleFetch.mock.calls.length;
    for (const googleUrl of ['', 'https://example.test/book.xlsx']) {
      const response = await post({ googleUrl });
      expect(response.status).toBe(400);
      expect((await response.json()).error).toContain('Google Sheet');
    }
    expect(googleFetch).toHaveBeenCalledTimes(calls);
  });

  it('returns download errors to the UI', async () => {
    googleFetch.mockResolvedValueOnce(new Response('', { status: 403 }));
    const response = await post({ googleUrl: 'https://docs.google.com/spreadsheets/d/private-sheet/edit' });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/403.*權限/);
  });
});
