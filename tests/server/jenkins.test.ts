import { describe, expect, it } from 'vitest';
import { triggerUat } from '../../src/server/jenkins.js';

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
    const prev = process.env.GED_JENKINS_LIVE;
    process.env.GED_JENKINS_LIVE = '1';
    try {
      const r = await triggerUat({
        url: 'https://jenkins-uat.example.local/job/demo',
        buildNumber: '76',
        simulate: 'live'
      });
      expect(r.ok).toBe(false);
      expect(r.status).toBeGreaterThanOrEqual(400);
    } finally {
      if (prev === undefined) delete process.env.GED_JENKINS_LIVE;
      else process.env.GED_JENKINS_LIVE = prev;
    }
  });
});
