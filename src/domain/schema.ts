import { normalizeFileName } from './fileName.js';
import { mergeWikiTpl } from './output.js';
import { readReleaseTrmJenkins } from './jiraWiki.js';
import type { GedDocument, WikiTpl } from './types.js';

export const SCHEMA_VERSION = 1;

const asString = (v: unknown): string => (v == null ? '' : String(v));
const asBool = (v: unknown): boolean => !!v;
const asNum = (v: unknown, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const saveDocument = (doc: GedDocument): string => {
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    fileName: normalizeFileName(doc.fileName),
    jiraSrc: asString(doc.jiraSrc),
    tcgTickets: doc.tcgTickets,
    trmTickets: doc.trmTickets,
    releaseTrmJenkins: readReleaseTrmJenkins(doc.releaseTrmJenkins),
    rt: doc.rt,
    su: doc.su,
    envs: doc.envs,
    outSel: doc.outSel,
    colWidths: doc.colWidths || {},
    tplApprove: asString(doc.tplApprove),
    tplDev: asString(doc.tplDev),
    wikiTpl: mergeWikiTpl(doc.wikiTpl),
    charLimit: asNum(doc.charLimit, 32767),
    bakKeep: asNum(doc.bakKeep, 3)
  };
  const json = JSON.stringify(payload, null, 2);
  const parsed = JSON.parse(json);
  if (parsed.jiraSrc !== payload.jiraSrc) throw new Error('序列化後無法讀回');
  return json;
};

export const loadDocument = (raw: string): GedDocument => {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('檔案損毀或不是 JSON');
  }
  if (!data || typeof data !== 'object') throw new Error('檔案格式不符');
  const o = data as Record<string, unknown>;
  const ver = asNum(o.schemaVersion, 0);
  if (ver > SCHEMA_VERSION) throw new Error(`檔案 schema 較新（v${ver}），此版本無法開啟`);
  if (ver < 1) throw new Error('缺少 schema 版本');
  return {
    schemaVersion: SCHEMA_VERSION,
    fileName: normalizeFileName(asString(o.fileName) || 'untitled.gedrel'),
    jiraSrc: asString(o.jiraSrc),
    tcgTickets: typeof o.tcgTickets === 'string' ? o.tcgTickets : undefined,
    trmTickets: typeof o.trmTickets === 'string' ? o.trmTickets : undefined,
    releaseTrmJenkins: readReleaseTrmJenkins(o.releaseTrmJenkins),
    rt: Array.isArray(o.rt) ? o.rt as GedDocument['rt'] : [],
    su: Array.isArray(o.su) ? o.su as GedDocument['su'] : [],
    envs: Array.isArray(o.envs) ? o.envs as GedDocument['envs'] : [],
    outSel: (o.outSel && typeof o.outSel === 'object' ? o.outSel : {}) as GedDocument['outSel'],
    colWidths: (o.colWidths && typeof o.colWidths === 'object' ? o.colWidths : {}) as GedDocument['colWidths'],
    tplApprove: asString(o.tplApprove),
    tplDev: asString(o.tplDev),
    wikiTpl: mergeWikiTpl(o.wikiTpl as Partial<WikiTpl> | undefined),
    charLimit: asNum(o.charLimit, 32767),
    bakKeep: asNum(o.bakKeep, 3)
  };
};
