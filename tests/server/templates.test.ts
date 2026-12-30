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
        releaseTrmJenkins: { dev: 'https://dev.example.test/', sit: 'https://sit.example.test/',
          uat:'https://uat.example.test/', sitProbeJob:'SIT  verify', uatProbeJob:'UAT verify' },
        envs: [{ name: 'CN Farm1', url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN', rows: [] }]
      }]
    });
    expect(saved.lastTplId).toBe('t9');
    expect(fs.existsSync(saved.tpls[0].folder)).toBe(true);
    expect(fs.existsSync(libraryPath())).toBe(true);
    const file = path.join(saved.tpls[0].folder, 'template.json');
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual(JSON.parse(JSON.stringify(saved.tpls[0])));
    fs.unlinkSync(file); // Existing libraries had empty per-template directories.
    const back = loadLibrary();
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).envs).toEqual(back.tpls[0].envs);
    expect(back.tpls[0].name).toBe('我的模板');
    expect((back.tpls[0].rt as string[][])[0][0]).toBe('DEV-1');
    expect(back.tpls[0].releaseTrmJenkins).toEqual(saved.tpls[0].releaseTrmJenkins);
    expect(back.tpls[0].releaseTrmJenkins?.uatProbeJob).toBe('UAT verify');
    expect(back.tpls[0].envs).toEqual([{ name: 'CN Farm1', url: 'farm1 jenkins ap url', wlL: 'general', vnL: 'general VN', wlS: 'independent', vnS: 'independent VN', rows: [] }]);
  });

  it('reads Jira drafts from each template file and strips issued keys, request IDs and pending links', () => {
    const ticket = {type:'SIT' as const,title:'測試批次',autoTitleSuffix:'',time:'2026-12-11T08:31',farms:['Farm2','Farm1'],
      key:'TRM-77',id:'old-request',pendingLinks:['TCG-8']};
    const jiraDrafts = {mode:'W' as const,titleSuffix:'共用',sources:['TRM-7','TCG-8'],
      outSel:{Farm2:{on:true,sort:1},Farm1:{on:true,sort:2}},tickets:[ticket]};
    const template={id:'t9',name:'Jira 編排',updated:'2026-12-11',def:true,note:'',folder:'',rt:[],su:[],envs:[],jiraDrafts};
    const saved=saveLibrary({tpls:[template]}).tpls[0];
    const file=path.join(saved.folder,'template.json');
    const disk=JSON.parse(fs.readFileSync(file,'utf8'));
    expect(disk.jiraDrafts.tickets[0]).toEqual({type:'SIT',title:'測試批次',autoTitleSuffix:'',time:ticket.time,farms:ticket.farms});
    disk.jiraDrafts.titleSuffix='已編輯';
    fs.writeFileSync(file,JSON.stringify(disk));
    expect(loadLibrary().tpls[0].jiraDrafts).toEqual(disk.jiraDrafts);
  });

  it('keeps each template in its own folder when their directory names collide', () => {
    const first = { id:'t1', name:'a b', updated:'2026-12-07', def:true, note:'', folder:'', rt:[], su:[], envs:[] };
    const second = { ...first, id:'t2', name:'a-b', folder:'a_b', def:false };
    const lib = saveLibrary({ tpls:[first, second] });
    expect(lib.tpls[0].folder).not.toBe(lib.tpls[1].folder);
    for (const t of loadLibrary().tpls) expect(JSON.parse(fs.readFileSync(path.join(t.folder, 'template.json'), 'utf8')).id).toBe(t.id);
  });

  it('removes the built-in demo from existing libraries and falls back to the retained default', () => {
    const google = { id:'t1', name:'Google Sheet 整包預設', updated:'2026-12-10', def:true, note:'', folder:'google-sheet-default', rt:[], su:[], envs:[] };
    const demo = { ...google, id:'t2', name:'B/F_DCS 精簡示範', def:false, folder:'bf-dcs' };
    const copy = { ...demo, id:'custom', folder:'my-copy' };
    const old = { lastTplId:demo.id, tpls:[google, demo, copy] };
    fs.writeFileSync(libraryPath(), JSON.stringify(old));
    const migrated = loadLibrary();
    expect(migrated.tpls.map(t => t.id)).toEqual(['t1', 'custom']);
    expect(migrated.lastTplId).toBe(google.id);
    expect(JSON.parse(fs.readFileSync(libraryPath(), 'utf8')).tpls).toEqual(migrated.tpls);
    expect(saveLibrary(old)).toEqual(migrated);
    const customDefault = saveLibrary({ lastTplId:copy.id, tpls:[demo, {...copy, def:true}, {...google, def:false}] });
    expect(customDefault.lastTplId).toBe(copy.id);
    expect(customDefault.tpls.find(t => t.def)?.id).toBe(copy.id);
  });

  it('loads the folder file when the legacy library still contains a masked URL', () => {
    const env = {name:'CN B2B', url:'https://masked.example.test/', rows:[]};
    const lib = saveLibrary({tpls:[{id:'t1',name:'Default',updated:'2026-12-07',def:true,note:'',folder:'',rt:[],su:[],envs:[env]}]});
    const file = path.join(lib.tpls[0].folder, 'template.json');
    const snapshot = JSON.parse(fs.readFileSync(file, 'utf8'));
    snapshot.envs[0].url = 'https://from-file.example.test/';
    fs.writeFileSync(file, JSON.stringify(snapshot));
    expect(loadLibrary().tpls[0].envs).toEqual(snapshot.envs);
    expect(JSON.parse(fs.readFileSync(libraryPath(), 'utf8')).tpls[0].envs).toEqual(snapshot.envs);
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

  it('preserves another window\'s save when a stale copy of the library is submitted', () => {
    const first = saveLibrary({ tpls:[], expectedRevision:'' });
    const entry = { id:'local', name:'Local', updated:'2026-12-07', def:true, note:'', folder:'', rt:[], su:[], envs:[] };
    saveLibrary({ tpls:[entry], expectedRevision:first.revision });
    expect(() => saveLibrary({ tpls:[], expectedRevision:first.revision })).toThrow(/其他視窗/);
    expect(loadLibrary().tpls[0].id).toBe('local');
  });
});
