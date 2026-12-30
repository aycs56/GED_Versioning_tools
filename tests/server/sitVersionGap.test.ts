import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fetchDeployedSitVersion } from '../../src/server/jenkins.js';

const mockFetch = vi.fn<typeof fetch>();
const credential = {user:'qa',token:'test-token'};
const job = 'https://jenkins.example.test/job/UAT%20Service';
const latest = () => new Response(JSON.stringify({ number: 30, result: 'SUCCESS' }), { headers: { 'Content-Type': 'application/json' } });
beforeEach(() => { mockFetch.mockReset(); vi.stubGlobal('fetch', mockFetch); });
afterEach(() => vi.unstubAllGlobals());

describe('read current UAT console SIT version', () => {
  it('pins the current build then GETs its console and returns only parsed data', async () => {
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('private-log-text\n[description-setter] Description set: SIT Service : 【 15 】', { headers: { 'Content-Type': 'text/plain' } }));
    const result = await fetchDeployedSitVersion(job, credential);
    expect(result).toMatchObject({ ok: true, buildNumber: 30, sitVersion: 15 });
    expect(mockFetch.mock.calls.map(c => String(c[0]))).toEqual([job + '/lastBuild/api/json?tree=number,result', job + '/30/consoleText']);
    expect(mockFetch.mock.calls.every(c => c[1]?.method === 'GET')).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/private-log-text|test-token/);
  });
  it('reads the DB build-no format rather than the script filename version', async () => {
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('[description-setter] Description set: [build no.] 64, [list] release-v1.25.3.lst', { headers: { 'Content-Type': 'text/plain' } }));
    expect(await fetchDeployedSitVersion(job, credential)).toMatchObject({ ok: true, buildNumber: 30, sitVersion: 64 });
  });
  it.each([401, 403, 404])('reports HTTP %s without a fabricated version', async status => {
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('private failure', { status }));
    const result = await fetchDeployedSitVersion(job, credential);
    expect(result.ok).toBe(false);
    expect(result.sitVersion).toBeUndefined();
    expect(result.status).toBe(status);
    expect(JSON.stringify(result)).not.toContain('private failure');
  });
  it('reports absent description without falling back to the UAT build number', async () => {
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('Build #30\nFinished: SUCCESS', { headers: { 'Content-Type': 'text/plain' } }));
    const result = await fetchDeployedSitVersion(job, credential);
    expect(result).toMatchObject({ ok: false, buildNumber: 30 });
    expect(result.sitVersion).toBeUndefined();
  });
  it('rejects a login page and cross-host redirects without leaking credentials', async () => {
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('<html>[description-setter] Description set: 【 15 】</html>', { headers: { 'Content-Type': 'text/html' } }));
    expect((await fetchDeployedSitVersion(job, credential)).ok).toBe(false);
    mockFetch.mockReset();
    mockFetch.mockResolvedValueOnce(latest()).mockResolvedValueOnce(new Response('', { status: 302, headers: { Location: 'https://other.example.test/consoleText' } }));
    expect((await fetchDeployedSitVersion(job, credential)).ok).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
  it('rejects write endpoints without a network call', async () => {
    expect((await fetchDeployedSitVersion(job + '/buildWithParameters', credential)).ok).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });
  it('handles connection failures without exposing console data', async () => {
    mockFetch.mockResolvedValueOnce(latest()).mockRejectedValueOnce(new Error('connection reset'));
    expect(await fetchDeployedSitVersion(job, credential)).toMatchObject({ ok: false, status: 502 });
  });
});
