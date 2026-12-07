import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-lastbuild-'));

const { fetchLastBuild, lastBuildApiUrl, resolveJobUrl } = await import('../../src/server/jenkins.js');
const cred = await import('../../src/server/credentials.js');

describe('lastBuildApiUrl / resolveJobUrl', () => {
  it('appends lastBuild/api/json and never points at buildWithParameters', () => {
    const url = lastBuildApiUrl('https://jenkins.example.com/job/UAT%20LGS');
    expect(url).toContain('/lastBuild/api/json');
    expect(url).not.toMatch(/buildWithParameters/i);
  });

  it('builds a job URL from a host root or a /job/ base', () => {
    expect(resolveJobUrl('https://jenkins.example.com', 'UAT - 01 TCG LGS Patch DB'))
      .toBe('https://jenkins.example.com/job/UAT%20-%2001%20TCG%20LGS%20Patch%20DB');
    expect(resolveJobUrl('https://jenkins.example.com/job/', 'UAT LGS'))
      .toBe('https://jenkins.example.com/job/UAT%20LGS');
    expect(resolveJobUrl('https://job', 'UAT LGS')).toBe('https://job/job/UAT%20LGS');
  });
});

describe('fetchLastBuild', () => {
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata');
    cred.saveCred('qa.user', 'test-token');
  });
  afterEach(() => {
    cred.clearCred();
    vi.unstubAllGlobals();
  });

  it('reads the latest UAT build and its actual predecessor for manual entry', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      expect(String(init?.method || 'GET').toUpperCase()).toBe('GET');
      expect(new URL(url).searchParams.get('tree')).toBe('builds[number,result]{0,2}');
      return new Response(JSON.stringify({ builds: [
        { number: 302, result: 'SUCCESS' }, { number: 298, result: 'FAILURE' }
      ] }), { headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetch);
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT%20LGS', { previous: true });
    expect(r).toMatchObject({ ok: true, number: 302, previousNumber: 298 });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it.each([null, { number: 0 }, { number: 302 }, { number: 'bad' }])('does not invent a previous build from %j', previous => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ builds: [
      { number: 302, result: 'SUCCESS' }, ...(previous ? [previous] : [])
    ] }), { headers: { 'Content-Type': 'application/json' } })));
    return fetchLastBuild('https://jenkins.example.com/job/UAT', { previous: true }).then(r => {
      expect(r.ok).toBe(false);
      expect(r.previousNumber).toBeUndefined();
      expect(r.msg).toMatch(/上一筆/);
    });
  });

  it('GETs the latest build number and does not POST', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      expect(String(init?.method || 'GET').toUpperCase()).toBe('GET');
      expect(String(url)).toMatch(/\/lastBuild\/api\/json/);
      expect(String(url)).not.toMatch(/buildWithParameters/i);
      return new Response(JSON.stringify({ number: 302, result: 'SUCCESS' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });
    vi.stubGlobal('fetch', fetch);
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT%20LGS');
    expect(r.ok).toBe(true);
    expect(r.number).toBe(302);
    expect(r.result).toBe('SUCCESS');
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('rejects the masked example.local host without calling the network', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const r = await fetchLastBuild('https://jenkins-uat.example.local/job/x');
    expect(r.ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reports 401 without a build number', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 401, headers: { 'Content-Type': 'text/plain' } })));
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT');
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(r.number).toBeUndefined();
  });

  it('tells Azure AD users to use Object ID when the saved user looks like email', async () => {
    cred.saveCred('qa.user@example.test', 'test-token');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 401, headers: { 'Content-Type': 'text/plain' } })));
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT');
    expect(r.ok).toBe(false);
    expect(r.msg).toMatch(/Object ID/);
  });

  it('does not follow Azure AD redirects or POST', async () => {
    const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(String(init?.method || 'GET').toUpperCase()).toBe('GET');
      expect(init?.redirect).toBe('manual');
      return new Response(null, {
        status: 302,
        headers: { Location: 'https://login.microsoftonline.com/common/oauth2/authorize' }
      });
    });
    vi.stubGlobal('fetch', fetch);
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT');
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(r.number).toBeUndefined();
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0][0])).not.toMatch(/microsoft/i);
  });

  it('refuses URLs that would trigger a build', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const r = await fetchLastBuild('https://jenkins.example.com/job/UAT/buildWithParameters');
    expect(r.ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
