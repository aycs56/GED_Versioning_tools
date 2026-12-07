import fs from 'node:fs';
import path from 'node:path';
import { tplDir } from './paths.js';
import type { ReleaseTrmJenkins } from '../domain/types.js';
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
};

export type TplLibrary = { lastTplId: string; tpls: TplBundle[] };

export const libraryPath = (): string => path.join(tplDir(), 'library.json');

const slug = (s: string) => String(s || 'tpl').replace(/[^\w\u4e00-\u9fff-]+/g, '_').slice(0, 40) || 'tpl';

export const loadLibrary = (): TplLibrary => {
  try {
    const o = JSON.parse(fs.readFileSync(libraryPath(), 'utf8')) as { lastTplId?: string; tpls?: TplBundle[] };
    const tpls = Array.isArray(o.tpls) ? o.tpls : [];
    return { lastTplId: String(o.lastTplId || ''), tpls };
  } catch {
    return { lastTplId: '', tpls: [] };
  }
};

const resolveTplFolder = (raw: string, id: string, name: string, root: string): string => {
  const fallback = path.join(root, slug(name || id));
  const s = String(raw || '').trim();
  if (!s) return fallback;
  const abs = path.isAbsolute(s) ? path.resolve(s) : path.join(root, s.replace(/^\\+|^\/+/, ''));
  const prefix = root.toLowerCase() + path.sep;
  if (abs.toLowerCase() === root.toLowerCase() || abs.toLowerCase().startsWith(prefix)) return abs;
  return fallback;
};

export const saveLibrary = (lib: { lastTplId?: string; tpls?: TplBundle[] }): TplLibrary => {
  const root = tplDir();
  const tpls = (lib.tpls || []).map((x, i) => {
    const id = String(x.id || 't' + (i + 1));
    const folder = resolveTplFolder(x.folder, id, String(x.name || id), root);
    fs.mkdirSync(folder, { recursive: true });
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
      releaseTrmJenkins: readReleaseTrmJenkins(x.releaseTrmJenkins)
    };
  });
  if (!tpls.some(t => t.def) && tpls[0]) tpls[0].def = true;
  const lastTplId = String(lib.lastTplId || tpls.find(t => t.def)?.id || tpls[0]?.id || '');
  const out: TplLibrary = { lastTplId, tpls };
  fs.writeFileSync(libraryPath(), JSON.stringify(out, null, 2), { encoding: 'utf8', mode: 0o600 });
  return out;
};

export const isUnderTplDir = (dir: string): boolean => {
  const root = path.resolve(tplDir());
  const abs = path.resolve(dir);
  const prefix = root.toLowerCase() + path.sep;
  return abs.toLowerCase() === root.toLowerCase() || abs.toLowerCase().startsWith(prefix);
};
