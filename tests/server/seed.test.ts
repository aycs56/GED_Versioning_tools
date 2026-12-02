import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-seed-'));
const { loadOfficialHosts } = await import('../../src/server/seed.js');

describe('official Jenkins host seed', () => {
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata-' + Math.random().toString(16).slice(2));
  });
  afterEach(() => {
    /* files stay in tmp */
  });

  it('loads jenkinsBase from APPDATA seed without containing credentials', () => {
    const dir = path.join(process.env.APPDATA!, 'GED_Versioning_tools', 'seed');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'jenkins-hosts.json'), JSON.stringify({
      jenkinsBase: 'https://uat-jenkins.example.test/job/',
      envAp: { Farm1: 'https://ap.example.test/' },
      rewrite: [{ from: 'https://jenkins-01.example.local/', to: 'https://ap.example.test/' }]
    }), 'utf8');
    const h = loadOfficialHosts();
    expect(h?.jenkinsBase).toBe('https://uat-jenkins.example.test/job/');
    expect(h?.envAp.Farm1).toBe('https://ap.example.test/');
    expect(JSON.stringify(h)).not.toMatch(/password|token|account/i);
  });
});
