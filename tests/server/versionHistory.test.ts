import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDocument } from '../../src/domain/schema.js';
import { listHistory, openHistory, saveHistory } from '../../src/server/versionHistory.js';

let root: string;
const doc = (jiraSrc = 'TRM-TEST') => loadDocument(JSON.stringify({ schemaVersion: 1, fileName: 'old.gedrel', jiraSrc }));
beforeEach(() => {
  fs.mkdirSync(path.resolve('.playwright-cli'), { recursive: true });
  root = fs.mkdtempSync(path.resolve('.playwright-cli/history-store-'));
  vi.stubEnv('APPDATA', path.join(root, 'appdata'));
});
afterEach(() => {
  vi.unstubAllEnvs();
  if (!root.startsWith(path.resolve('.playwright-cli') + path.sep)) throw new Error('Unexpected test directory');
  fs.rmSync(root, { recursive: true });
});

describe('project version history', () => {
  it('creates an empty project-local directory and lists only direct .gedrel files', () => {
    expect(listHistory(root)).toEqual({ directory: path.join(root, 'version history'), files: [] });
    const dir = path.join(root, 'version history');
    fs.writeFileSync(path.join(dir, 'ignore.txt'), 'text');
    fs.writeFileSync(path.join(dir, 'ignore.gedrel.bak'), 'backup');
    fs.mkdirSync(path.join(dir, 'nested.gedrel'));
    saveHistory(root, 'Release A', doc());
    expect(listHistory(root).files.map(f => f.name)).toEqual(['Release A.gedrel']);
  });

  it('saves and reopens the selected name with one suffix and the actual file name', () => {
    const out = saveHistory(root, '中文 release.gedrel', doc());
    expect(out.path).toBe(path.join(root, 'version history', '中文 release.gedrel'));
    expect(openHistory(root, '中文 release.gedrel').doc).toMatchObject({ fileName: '中文 release.gedrel', jiraSrc: 'TRM-TEST' });
  });

  it('detects case-insensitive collisions and leaves the original bytes untouched until confirmation', () => {
    const out = saveHistory(root, 'Release', doc('BEFORE'));
    const before = fs.readFileSync(out.path);
    expect(() => saveHistory(root, 'release', doc('AFTER'))).toThrow(expect.objectContaining({ status: 409, code: 'FILE_EXISTS', fileName: 'Release.gedrel' }));
    expect(fs.readFileSync(out.path)).toEqual(before);
    const saved = saveHistory(root, 'release', doc('AFTER'), true);
    expect(saved.path).toBe(out.path);
    expect(openHistory(root, 'RELEASE.gedrel').doc.jiraSrc).toBe('AFTER');
    expect(JSON.parse(fs.readFileSync(saved.bak!, 'utf8')).jiraSrc).toBe('BEFORE');
  });

  it.each(['', '.gedrel', '../outside', '..\\outside', 'C:\\outside', '/outside', 'CON', 'nul.txt', 'bad:name', 'name.', 'a'.repeat(181)])('rejects invalid file name %j', name => {
    expect(() => saveHistory(root, name, doc())).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => openHistory(root, name)).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('returns not found for a disappeared file and does not modify corrupt files', () => {
    expect(() => openHistory(root, 'missing.gedrel')).toThrow(expect.objectContaining({ status: 404 }));
    const file = path.join(root, 'version history', 'broken.gedrel');
    fs.writeFileSync(file, 'not JSON');
    expect(() => openHistory(root, 'broken.gedrel')).toThrow(/JSON/);
    expect(fs.readFileSync(file, 'utf8')).toBe('not JSON');
  });

  it('rejects a junction that redirects the history directory outside the project', () => {
    const external = path.join(root, 'outside');
    fs.mkdirSync(external);
    const junction = path.join(root, 'version history');
    fs.symlinkSync(external, junction, 'junction');
    expect(() => listHistory(root)).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => saveHistory(root, 'no-escape', doc())).toThrow();
    expect(fs.readdirSync(external)).toEqual([]);
    fs.unlinkSync(junction);
  });

  it('excludes linked entries and refuses to open or replace them', () => {
    const dir = listHistory(root).directory;
    const external = path.join(root, 'outside');
    fs.mkdirSync(external);
    const junction = path.join(dir, 'linked.gedrel');
    fs.symlinkSync(external, junction, 'junction');
    expect(listHistory(root).files).toEqual([]);
    expect(() => openHistory(root, 'linked.gedrel')).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => saveHistory(root, 'linked', doc(), true)).toThrow();
    expect(fs.readdirSync(external)).toEqual([]);
    fs.unlinkSync(junction);
  });

  it('refuses hard-linked files that share content with a path outside history', () => {
    const directory = listHistory(root).directory;
    const original = path.join(root, 'external.gedrel');
    fs.writeFileSync(original, JSON.stringify(doc('EXTERNAL')));
    fs.linkSync(original, path.join(directory, 'alias.gedrel'));
    expect(listHistory(root).files).toEqual([]);
    expect(() => openHistory(root, 'alias')).toThrow();
    expect(() => saveHistory(root, 'alias', doc('REPLACED'), true)).toThrow();
    expect(JSON.parse(fs.readFileSync(original, 'utf8')).jiraSrc).toBe('EXTERNAL');
  });
});
