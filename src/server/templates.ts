import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { tplDir } from './paths.js';
import type { ReleaseTrmJenkins, TrmTemplate } from '../domain/types.js';
import { readTrmTemplate } from '../domain/schema.js';
import { readReleaseTrmJenkins } from '../domain/jiraWiki.js';

export type TplBundle = {
  id: string;
  name: string;
  updated: string;
  def: boolean;
  note: string;
  folder: string;
  rt: unknown;
  su: unknown;
  envs: unknown;
  releaseTrmJenkins?: ReleaseTrmJenkins;
  jiraDrafts?: TrmTemplate;
  snapshotDate?: string;
};

export type TplLibrary = { lastTplId: string; tpls: TplBundle[]; revision?: string };

export const libraryPath = (): string => path.join(tplDir(), 'library.json');

const isRetiredDemo = (t: TplBundle) => t.id === 't2' && t.name === 'B/F_DCS 精簡示範';

const slug = (s: string) => String(s || 'tpl').replace(/[^\w\u4e00-\u9fff-]+/g, '_').slice(0, 40) || 'tpl';

export const loadLibrary = (): TplLibrary => {
  const lib = readLibrary();
  return lib.revision === '' ? lib : saveLibrary(lib);
};

// Read individual template edits without rewriting the user's AppData during export.
export const readLibrary = (): TplLibrary => {
  const file = libraryPath();
  if (!fs.existsSync(file)) return { lastTplId: '', tpls: [], revision:'' };
  const lib = JSON.parse(fs.readFileSync(file, 'utf8')) as TplLibrary;
  if (!Array.isArray(lib.tpls)) throw new Error('無法讀取模板庫');
  const root = tplDir();
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('模板資料夾不能使用連結');
  for (const entry of lib.tpls) {
    if (isRetiredDemo(entry)) continue;
    const folder = resolveTplFolder(entry.folder, entry.id, entry.name, root);
    const directory = fs.lstatSync(folder, { throwIfNoEntry: false });
    if (!directory) continue;
    if (!directory.isDirectory()) throw new Error('模板資料夾不能使用連結');
    const file = path.join(folder, 'template.json');
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue; // Upgrade a library created before individual files existed.
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('模板檔案必須是一般檔案');
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as TplBundle;
    if (saved.id !== entry.id) continue; // Legacy entries can share a folder.
    if (![saved.rt, saved.su, saved.envs].every(Array.isArray)) throw new Error('模板檔案缺少整包資料');
    Object.assign(entry, {
      rt:saved.rt, su:saved.su, envs:saved.envs, updated:saved.updated,
      releaseTrmJenkins:saved.releaseTrmJenkins, snapshotDate:saved.snapshotDate, jiraDrafts:saved.jiraDrafts
    });
  }
  return { lastTplId: lib.lastTplId, tpls: lib.tpls.filter(t => !isRetiredDemo(t)) };
};

const resolveTplFolder = (raw: string, id: string, name: string, root: string): string => {
  const fallback = path.join(root, slug(name || id));
  const s = String(raw || '').trim();
  if (!s) return fallback;
  const abs = path.resolve(root, s);
  const prefix = root.toLowerCase() + path.sep;
  if (abs.toLowerCase().startsWith(prefix) && path.dirname(abs).toLowerCase() === root.toLowerCase()) return abs;
  return fallback;
};

function writeJson(file: string, json: string) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat) {
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('模板檔案必須是一般檔案');
    if (fs.readFileSync(file, 'utf8') === json) return;
  }
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, json, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    fs.renameSync(temporary, file);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

const revisionOf = (content: string) => createHash('sha256').update(content).digest('hex');

export const saveLibrary = (lib: { lastTplId?: string; tpls?: TplBundle[]; expectedRevision?: string }): TplLibrary => {
  const root = tplDir();
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('模板資料夾不能使用連結');
  const file = libraryPath();
  if (lib.expectedRevision !== undefined) {
    const revision = fs.existsSync(file) ? revisionOf(fs.readFileSync(file, 'utf8')) : '';
    if (lib.expectedRevision !== revision) throw new Error('模板庫已在其他視窗更新，請重新整理後再試');
  }
  const folders = new Set<string>();
  const tpls = (lib.tpls || []).filter(x => !isRetiredDemo(x)).map((x, i) => {
    const id = String(x.id || 't' + (i + 1));
    const baseFolder = resolveTplFolder(x.folder, id, String(x.name || id), root);
    let folder = baseFolder;
    for (let n = 2; folders.has(folder.toLowerCase()); n++) folder = baseFolder + '-' + n;
    folders.add(folder.toLowerCase());
    fs.mkdirSync(folder, { recursive: true });
    if (!fs.lstatSync(folder).isDirectory()) throw new Error('模板資料夾不能使用連結');
    return {
      id,
      name: String(x.name || id),
      updated: String(x.updated || new Date().toISOString().slice(0, 10)),
      def: !!x.def,
      note: String(x.note || ''),
      folder,
      rt: x.rt,
      su: x.su,
      envs: x.envs,
      releaseTrmJenkins: readReleaseTrmJenkins(x.releaseTrmJenkins),
      jiraDrafts: readTrmTemplate(x.jiraDrafts),
      snapshotDate: typeof x.snapshotDate === 'string' ? x.snapshotDate : undefined
    };
  });
  if (!tpls.some(t => t.def) && tpls[0]) tpls[0].def = true;
  const lastTplId = tpls.find(t => t.id === lib.lastTplId)?.id || tpls.find(t => t.def)?.id || '';
  const out: TplLibrary = { lastTplId, tpls };
  const json = JSON.stringify(out, null, 2);
  for (const bundle of tpls) writeJson(path.join(bundle.folder, 'template.json'), JSON.stringify(bundle, null, 2));
  writeJson(file, json);
  return { ...out, revision:revisionOf(json) };
};

export const isUnderTplDir = (dir: string): boolean => {
  const root = path.resolve(tplDir());
  const abs = path.resolve(dir);
  const prefix = root.toLowerCase() + path.sep;
  return abs.toLowerCase() === root.toLowerCase() || abs.toLowerCase().startsWith(prefix);
};
