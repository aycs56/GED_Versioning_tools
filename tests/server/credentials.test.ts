import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-cred-'));
const cred = await import('../../src/server/credentials.js');

describe('Jenkins credentials store', () => {
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata');
  });
  afterEach(() => {
    cred.clearCred();
  });

  it('saves outside the project and reports status without echoing the token', () => {
    cred.saveCred('qa.user', 's3cret-token');
    const s = cred.credStatus();
    expect(s.set).toBe(true);
    expect(s.user).toBe('qa.user');
    expect(JSON.stringify(s)).not.toMatch(/s3cret-token/);
    const raw = fs.readFileSync(path.join(process.env.APPDATA!, 'GED_Versioning_tools', 'jenkins.cred.json'), 'utf8');
    expect(raw).toContain('s3cret-token');
  });

  it('clears the stored file', () => {
    cred.saveCred('qa.user', 's3cret-token');
    cred.clearCred();
    expect(cred.credStatus().set).toBe(false);
  });
});
