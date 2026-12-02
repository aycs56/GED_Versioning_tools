import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDocument } from '../../src/domain/schema.js';
import { readGedrel, writeGedrel } from '../../src/server/files.js';

const sample = (jiraSrc: string) => loadDocument(JSON.stringify({ schemaVersion: 1, fileName: 'release.gedrel', jiraSrc }));
let dir: string;
beforeEach(() => {
  const base = path.resolve('.playwright-cli');
  fs.mkdirSync(base, { recursive: true });
  dir = fs.mkdtempSync(path.join(base, 'history-write-'));
  vi.stubEnv('APPDATA', path.join(dir, 'appdata'));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  if (!dir.startsWith(path.resolve('.playwright-cli') + path.sep)) throw new Error('Unexpected test directory');
  fs.rmSync(dir, { recursive: true });
});

describe('protected history writes', () => {
  it('does not clobber a file that appears during a new-file write', () => {
    const file = path.join(dir, 'race.gedrel');
    const link = fs.linkSync;
    vi.spyOn(fs, 'linkSync').mockImplementationOnce((from, to) => {
      fs.writeFileSync(file, 'concurrent content');
      return link(from, to);
    });
    expect(() => writeGedrel(file, sample('REPLACEMENT'), { overwrite: false })).toThrow(expect.objectContaining({ code: 'EEXIST' }));
    expect(fs.readFileSync(file, 'utf8')).toBe('concurrent content');
    expect(fs.readdirSync(dir).filter(f => f.endsWith('.tmp'))).toEqual([]);
  });
  it('keeps the original bytes when a name already exists without overwrite permission', () => {
    const file = path.join(dir, 'release.gedrel');
    writeGedrel(file, sample('TRM-ORIGINAL'));
    const before = fs.readFileSync(file);
    expect(() => writeGedrel(file, sample('TRM-REPLACEMENT'), { overwrite: false })).toThrow();
    expect(fs.readFileSync(file)).toEqual(before);
  });

  it('creates a new file without overwrite permission and backs up only confirmed replacement', () => {
    const file = path.join(dir, 'release.gedrel');
    expect(writeGedrel(file, sample('TRM-ONE'), { overwrite: false }).bak).toBeUndefined();
    const result = writeGedrel(file, sample('TRM-TWO'), { overwrite: true });
    expect(readGedrel(result.path).jiraSrc).toBe('TRM-TWO');
    expect(readGedrel(result.bak!).jiraSrc).toBe('TRM-ONE');
    expect(fs.readdirSync(dir).filter(f => f.endsWith('.tmp'))).toEqual([]);
  });
});
