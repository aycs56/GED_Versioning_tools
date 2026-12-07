import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-tpl-'));
const { loadLibrary, saveLibrary, isUnderTplDir, libraryPath } = await import('../../src/server/templates.js');
const { tplDir } = await import('../../src/server/paths.js');

describe('template library store', () => {
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  });
  afterEach(() => {
    try { fs.rmSync(process.env.APPDATA!, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  it('round-trips bundles and creates the template folder', () => {
    const saved = saveLibrary({
      lastTplId: 't9',
      tpls: [{
        id: 't9', name: '我的模板', updated: '2026-12-01', def: true, note: '', folder: '',
        rt: [['DEV-1', '', 'N/A', 'SIT-1', '']], su: [{ alias: 'A', sit: 'SIT-1', uat: 'UAT-1', wl: false }],
        releaseTrmJenkins: { dev: 'https://dev.example.test/', sit: 'https://sit.example.test/' },
        envs: [{ name: 'CN Farm1', url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN', rows: [] }]
      }]
    });
    expect(saved.lastTplId).toBe('t9');
    expect(fs.existsSync(saved.tpls[0].folder)).toBe(true);
    expect(fs.existsSync(libraryPath())).toBe(true);
    const back = loadLibrary();
    expect(back.tpls[0].name).toBe('我的模板');
    expect((back.tpls[0].rt as string[][])[0][0]).toBe('DEV-1');
    expect(back.tpls[0].releaseTrmJenkins).toEqual({ dev: 'https://dev.example.test/', sit: 'https://sit.example.test/' });
    expect(back.tpls[0].envs).toEqual([{ name: 'CN Farm1', url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN', rows: [] }]);
  });

  it('rewrites drive-root relative folders into the AppData template directory', () => {
    const saved = saveLibrary({
      lastTplId: 't1',
      tpls: [{
        id: 't1', name: 'Google Sheet 整包預設', updated: '2026-12-01', def: true, note: '',
        folder: '\\google-sheet-default', rt: [], su: [], envs: []
      }]
    });
    expect(saved.tpls[0].folder.toLowerCase().startsWith(tplDir().toLowerCase())).toBe(true);
    expect(fs.existsSync(saved.tpls[0].folder)).toBe(true);
  });

  it('rejects paths outside the template root', () => {
    tplDir();
    expect(isUnderTplDir(tplDir())).toBe(true);
    expect(isUnderTplDir(path.join(tplDir(), 'google-sheet-default'))).toBe(true);
    expect(isUnderTplDir(path.join(os.homedir(), 'Desktop'))).toBe(false);
  });
});
