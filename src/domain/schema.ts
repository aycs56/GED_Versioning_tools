import { normalizeFileName } from './fileName.js';
import { mergeWikiTpl } from './output.js';
import { readReleaseTrmJenkins } from './jiraWiki.js';
import type { GedDocument, TrmComposer, TrmTemplate, WikiTpl } from './types.js';

export const SCHEMA_VERSION = 1;

const asString = (v: unknown): string => (v == null ? '' : String(v));
const asBool = (v: unknown): boolean => !!v;
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(s => typeof s === 'string');
function trmOptions(state: TrmTemplate | TrmComposer) {
  if (!['V','W'].includes(state.mode) || (state.titleSuffix !== undefined && typeof state.titleSuffix !== 'string') ||
    !Array.isArray(state.sources) || !state.sources.every(s => s === null || typeof s === 'string') ||
    !Array.isArray(state.tickets)) throw new Error('Jira TRM 工單資料格式有誤');
  return {mode:state.mode, titleSuffix:state.titleSuffix, sources:[...state.sources]};
}
function trmFields(t: TrmTemplate['tickets'][number]) {
  if (!t || !['PRD','SIT'].includes(t.type) || !(t.title === null || typeof t.title === 'string') ||
    (t.autoTitleSuffix != null && typeof t.autoTitleSuffix !== 'string') || typeof t.time !== 'string' || !strings(t.farms))
    throw new Error('Jira TRM 工單資料格式有誤');
  return {type:t.type, title:t.title, autoTitleSuffix:t.autoTitleSuffix, time:t.time, farms:[...new Set(t.farms)]};
}
export function readTrmTemplate(value?: TrmTemplate): TrmTemplate | undefined {
  if (value == null) return undefined;
  const options = trmOptions(value);
  if (!value.outSel || typeof value.outSel !== 'object' || Array.isArray(value.outSel)) throw new Error('模板的 Farm 設定有誤');
  const outSel = Object.fromEntries(Object.entries(value.outSel).map(([name, item]) => {
    if (!item || typeof item.on !== 'boolean' || !Number.isFinite(item.sort)) throw new Error('模板的 Farm 設定有誤');
    return [name, {on:item.on,sort:item.sort}];
  }));
  return {...options, outSel, tickets:value.tickets.map(trmFields)};
}
function readTrmComposer(value: unknown): TrmComposer | undefined {
  if (value == null) return undefined;
  const state = value as TrmComposer;
  const options = trmOptions(state);
  const ids = new Set<string>();
  const tickets = state.tickets.map(t => {
    const fields = trmFields(t);
    if (!t || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(t.id) || ids.has(t.id) ||
      typeof t.key !== 'string' || (t.key && !/^TRM-[1-9]\d*$/.test(t.key)) || !strings(t.pendingLinks))
      throw new Error('Jira TRM 工單資料格式有誤');
    ids.add(t.id);
    return {...fields, id:t.id, key:t.key, pendingLinks:[...new Set(t.pendingLinks)]};
  });
  return {...options, tickets};
}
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
    trmComposer: readTrmComposer(doc.trmComposer),
    releaseTrmJenkins: readReleaseTrmJenkins(doc.releaseTrmJenkins),
    rt: doc.rt,
    su: doc.su,
    envs: doc.envs,
    outSel: doc.outSel,
    colWidths: doc.colWidths || {},
    tplApprove: asString(doc.tplApprove),
    tplDev: asString(doc.tplDev),
    tplMarkSu: doc.tplMarkSu,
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
    trmComposer: readTrmComposer(o.trmComposer),
    releaseTrmJenkins: readReleaseTrmJenkins(o.releaseTrmJenkins),
    rt: Array.isArray(o.rt) ? o.rt as GedDocument['rt'] : [],
    su: Array.isArray(o.su) ? o.su as GedDocument['su'] : [],
    envs: Array.isArray(o.envs) ? o.envs as GedDocument['envs'] : [],
    outSel: (o.outSel && typeof o.outSel === 'object' ? o.outSel : {}) as GedDocument['outSel'],
    colWidths: (o.colWidths && typeof o.colWidths === 'object' ? o.colWidths : {}) as GedDocument['colWidths'],
    tplApprove: asString(o.tplApprove),
    tplDev: asString(o.tplDev),
    tplMarkSu: typeof o.tplMarkSu === 'string' ? o.tplMarkSu : undefined,
    wikiTpl: mergeWikiTpl(o.wikiTpl as Partial<WikiTpl> | undefined),
    charLimit: asNum(o.charLimit, 32767),
    bakKeep: asNum(o.bakKeep, 3)
  };
};
