import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { triggerUat } from '../../src/server/jenkins.js';
import { saveCred, clearCred } from '../../src/server/credentials.js';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-push-'));

describe('triggerUat', () => {
  it('simulates success and increments from mockLast', async () => {
    const r = await triggerUat({
      url: 'https://jenkins-uat.example.local/job/demo',
      buildNumber: '76',
      simulate: 'ok',
      mockLast: 26
    });
    expect(r.ok).toBe(true);
    expect(r.rollback).toBe(26);
    expect(r.newBuild).toBe(27);
    expect(r.msg).toMatch(/模擬/);
  });

  it('simulates 401 without writing a build number', async () => {
    const r = await triggerUat({
      url: 'https://jenkins-uat.example.local/job/demo',
      buildNumber: '76',
      simulate: '401'
    });
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(r.newBuild).toBeUndefined();
  });

  it('blocks live calls to example.local even when asked', async () => {
    const r = await triggerUat({
      url: 'https://jenkins-uat.example.local/job/demo',
      buildNumber: '76',
      simulate: 'live'
    });
    expect(r.ok).toBe(false);
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.newBuild).toBeUndefined();
  });
});

describe('triggerUat live', () => {
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata');
    saveCred('qa.user', 'test-token');
  });
  afterEach(() => {
    clearCred();
    vi.unstubAllGlobals();
  });

  it('GETs lastBuild, then POSTs BUILD_NUMBER and LIST_FILE', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url);
      const m = String(init?.method || 'GET').toUpperCase();
      if (m === 'POST') {
        expect(u).toMatch(/\/buildWithParameters$/);
        expect(u).not.toMatch(/microsoft/i);
        const body = decodeURIComponent(String(init?.body || ''));
        expect(body).toContain('BUILD_NUMBER=76');
        expect(body).toContain('LIST_FILE=a.lst,b.lst');
        return new Response('', {
          status: 201,
          headers: { Location: 'https://jenkins.example.com/queue/item/9/' }
        });
      }
      if (/crumbIssuer/.test(u)) {
        return new Response(JSON.stringify({ crumb: 'crumb-1', crumbRequestField: 'Jenkins-Crumb' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Set-Cookie': 'JSESSIONID=abc; Path=/' }
        });
      }
      if (/queue\/item\/9/.test(u)) {
        return new Response(JSON.stringify({ executable: { number: 83 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (/lastBuild/.test(u)) {
        return new Response(JSON.stringify({ number: 82, result: 'SUCCESS' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('no', { status: 404 });
    });
    vi.stubGlobal('fetch', fetch);
    const r = await triggerUat({
      url: 'https://jenkins.example.com/job/UAT%20LGS',
      buildNumber: '76',
      listFile: 'a.lst,b.lst',
      simulate: 'live'
    });
    expect(r.ok).toBe(true);
    expect(r.rollback).toBe(82);
    expect(r.newBuild).toBe(83);
    const post = fetch.mock.calls.find(c => String(c[1]?.method || '').toUpperCase() === 'POST');
    expect(post).toBeTruthy();
    const headers = (post?.[1]?.headers || {}) as Record<string, string>;
    expect(String(headers['Jenkins-Crumb'] || headers['jenkins-crumb'] || '')).toBe('crumb-1');
    expect(fetch.mock.calls.some(c => String(c[1]?.method || 'GET').toUpperCase() === 'POST' && /buildWithParameters/.test(String(c[0])))).toBe(true);
    expect(fetch.mock.calls.every(c => String(c[1]?.method || 'GET').toUpperCase() !== 'POST' || /buildWithParameters/.test(String(c[0])))).toBe(true);
  });

  it('omits LIST_FILE when the script is N/A', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url);
      const m = String(init?.method || 'GET').toUpperCase();
      if (m === 'POST') {
        const body = decodeURIComponent(String(init?.body || ''));
        expect(body).toContain('BUILD_NUMBER=76');
        expect(body).not.toMatch(/LIST_FILE/);
        return new Response('', { status: 201, headers: { Location: 'https://jenkins.example.com/queue/item/1/' } });
      }
      if (/crumbIssuer/.test(u)) return new Response('none', { status: 404 });
      if (/queue\/item/.test(u)) {
        return new Response(JSON.stringify({ executable: { number: 10 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (/lastBuild/.test(u)) {
        return new Response(JSON.stringify({ number: 9, result: 'SUCCESS' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('no', { status: 404 });
    });
    vi.stubGlobal('fetch', fetch);
    const r = await triggerUat({
      url: 'https://jenkins.example.com/job/UAT%20LGS',
      buildNumber: '76',
      listFile: 'N/A',
      simulate: 'live'
    });
    expect(r.ok).toBe(true);
    expect(r.newBuild).toBe(10);
  });

  it('does not write a new build number on 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const m = String(init?.method || 'GET').toUpperCase();
      if (m === 'POST') return new Response('no', { status: 401 });
      if (/crumbIssuer/.test(String(url))) return new Response('none', { status: 404 });
      if (/lastBuild/.test(String(url))) {
        return new Response(JSON.stringify({ number: 5, result: 'SUCCESS' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('no', { status: 404 });
    }));
    const r = await triggerUat({
      url: 'https://jenkins.example.com/job/UAT',
      buildNumber: '76',
      simulate: 'live'
    });
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(r.newBuild).toBeUndefined();
  });
});
