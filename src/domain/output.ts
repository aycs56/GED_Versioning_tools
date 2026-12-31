import { farmOf } from './envName.js';
import { hasScript, isDbSitRow, isHeaderRow, isSectionRow, lastBuildNumber, normalizeScriptList } from './releaseTrm.js';
import type { EnvTable, ReleaseRow, SitUatRow, WikiTpl } from './types.js';

export const DEFAULT_WIKI_TPL: WikiTpl = {
  executeOn: '* Execute on {farm} Jenkins（{url}）',
  deploy: '* Deployment {group} Start',
  deployDb: '* Deployment {group} DB Start',
  group: '** ||{group}||',
  panel: '** {panel:title=Deployment {title} Start}',
  header: '||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||',
  row: '| {prod}| Y| {sit}| {rb}| {uat}| {comment}| {upload}| | {remark}|',
  wl: '|{label} {kind}|Y|X|X|X|{names}|X| | |'
};

const TOKEN = /\{(farm|url|group|title|prod|sit|rb|uat|comment|upload|remark|label|kind|names)\}/g;

export const applyWikiTpl = (tpl: string, vars: Record<string, string>): string =>
  String(tpl || '').replace(TOKEN, (_, k: string) => vars[k] ?? '');

export const mergeWikiTpl = (v?: Partial<WikiTpl> | null): WikiTpl => ({
  executeOn: (v && v.executeOn) || DEFAULT_WIKI_TPL.executeOn,
  deploy: (v && v.deploy) || DEFAULT_WIKI_TPL.deploy,
  deployDb: (v && v.deployDb) || DEFAULT_WIKI_TPL.deployDb,
  group: (v && v.group) || DEFAULT_WIKI_TPL.group,
  panel: (v && v.panel) || DEFAULT_WIKI_TPL.panel,
  header: (v && v.header) || DEFAULT_WIKI_TPL.header,
  row: (v && v.row) || DEFAULT_WIKI_TPL.row,
  wl: (v && v.wl) || DEFAULT_WIKI_TPL.wl
});
const outputRank = (value: number | string | undefined) => {
  const n = Number(String(value ?? '').trim() || 1);
  return Number.isFinite(n) ? n : 1;
};

const rtMap = (rt: ReleaseRow[]) => {
  const m = new Map<string, ReleaseRow>();
  for (const r of rt) {
    if (isHeaderRow(r) || isSectionRow(r)) continue;
    const k = (r.d || '').trim();
    if (k) m.set(k, r);
  }
  return m;
};

const uatNoOf = (row: SitUatRow) => {
  const v = row.uatNo != null && String(row.uatNo).trim() !== '' ? String(row.uatNo).trim() : (row.p ? String(row.p.uat) : '');
  return v;
};

type FarmRow = {
  tab: string;
  e: EnvTable;
  r: EnvTable['rows'][number];
  sit: string;
  rb: string;
  uat: string;
  comment: string;
  db: boolean;
  includeWeblogicSteps: boolean;
};

function restoreFarmScript(source: string, saved: string): string {
  // Old single-line inputs stripped CR/LF when a Farm inherited the full script list.
  const full = source.trim();
  if (saved && /[\r\n]/.test(full) && (saved === full || saved === full.replace(/[\r\n]/g, ''))) {
    return normalizeScriptList(full);
  }
  return saved;
}

const rowsOfFarm = (farm: string, rt: ReleaseRow[], su: SitUatRow[], envs: EnvTable[]): FarmRow[] => {
  const map = rtMap(rt);
  const out: FarmRow[] = [];
  for (const e of envs.filter(x => farmOf(x.name) === farm)) {
    for (const r of e.rows) {
      if (r.incl === false) continue;
      const row = su[r.bind];
      if (!row || row.incl === false) continue;
      const matched = map.get((row.sit || '').trim());
      const ver = matched ? lastBuildNumber(matched.e) : '';
      if (!ver) continue;
      const script = matched && hasScript(matched.c) ? matched.c.trim() : '';
      const st = restoreFarmScript(script, (row.scriptEnvs[farm] || '').trim());
      if (script && !st) continue;
      const noRollback = r.noRb || /^x$/i.test(String(r.upload ?? '').trim()) ||
        (!(row.uat || '').includes('/') && isDbSitRow(row));
      out.push({
        tab: e.name,
        includeWeblogicSteps: row.wl,
        e,
        r,
        sit: ver,
        rb: noRollback ? 'X' : (row.rollbackNo || row.p?.rb || '?'),
        uat: uatNoOf(row) || '?',
        comment: script ? st : r.manual,
        db: /DB/.test(r.prod) && !r.wl && !r.vn
      });
    }
  }
  return out;
};

export const generateFarmWiki = (
  farm: string,
  mode: 'V' | 'W',
  data: { rt: ReleaseRow[]; su: SitUatRow[]; envs: EnvTable[]; wikiTpl?: Partial<WikiTpl> }
): string => {
  const { rt, su, envs } = data;
  const wiki = mergeWikiTpl(data.wikiTpl);
  const rows = rowsOfFarm(farm, rt, su, envs);
  if (!rows.length) return '';
  const urlRaw = (envs.find(e => farmOf(e.name) === farm && (e.url || '').trim()) || { url: '' }).url;
  const url = (urlRaw || '').trim() || '(未設定)';
  // Stable sort preserves table and row order on ties. Map preserves the first occurrence of each group.
  const dbGroups = new Map<string, FarmRow[]>(), groups = new Map<string, FarmRow[]>();
  for (const x of rows.sort((a, b) => outputRank(a.r.sort) - outputRank(b.r.sort))) {
    const target = x.db ? dbGroups : groups;
    const group = target.get(x.r.group);
    if (group) group.push(x);
    else target.set(x.r.group, [x]);
  }
  const e0 = envs.find(e => farmOf(e.name) === farm);
  const rowLine = (x: FarmRow) => applyWikiTpl(wiki.row, {
    prod: x.r.prod, sit: x.sit, rb: x.rb, uat: x.uat, comment: x.comment, upload: x.r.upload, remark: x.r.remark
  });
  const wlLine = (label: string, kind: string, names: string) => applyWikiTpl(wiki.wl, { label, kind, names });
  const buckets = new Map<string, { names: string; labels: Set<string>; rows: FarmRow[]; seen: Set<FarmRow> }>();
  if (mode === 'W') {
    const addTo = (lb: string, machine: string, row: FarmRow) => {
      const key = machine?.trim();
      if (!key) return;
      const b = buckets.get(key) || { names: key, labels: new Set<string>(), rows: [], seen: new Set<FarmRow>() };
      if (row.includeWeblogicSteps) b.labels.add(lb?.trim() || '(未設定標籤)');
      if (!b.seen.has(row)) { b.seen.add(row); b.rows.push(row); }
      buckets.set(key, b);
    };
    for (const group of groups.values()) for (const x of group) {
      addTo(x.e.wlS, x.r.wl, x);
      addTo(x.e.vnS, x.r.vn, x);
    }
  }
  const emitted = new Set<string>();
  const farmLabel = farm === 'B2B' ? 'Farm1(B2B)' : farm;
  const L = [applyWikiTpl(wiki.executeOn, { farm: farmLabel, url })];
  for (const [g, db] of dbGroups) {
    const gvars = { group: g };
    L.push(applyWikiTpl(wiki.deployDb, gvars), applyWikiTpl(wiki.group, gvars), wiki.header, ...db.map(rowLine));
    if (mode === 'V') L.push('');
  }
  for (const [g, nd] of groups) {
    const gvars = { group: g };
    if (mode === 'V') {
      const checked = nd.filter(x => x.includeWeblogicSteps);
      const w = [...new Set(checked.map(x => x.r.wl).filter(Boolean))].join(',');
      const v = [...new Set(checked.map(x => x.r.vn).filter(Boolean))].join(',');
      L.push(applyWikiTpl(wiki.deploy, gvars), applyWikiTpl(wiki.group, gvars), wiki.header);
      if (w) L.push(wlLine(e0?.wlL || '', 'Stop', w));
      if (v) L.push(wlLine(e0?.vnL || '', 'Stop', v));
      L.push(...nd.map(rowLine));
      if (v) L.push(wlLine(e0?.vnL || '', 'Start', v));
      if (w) L.push(wlLine(e0?.wlL || '', 'Start', w));
      L.push('');
    } else {
      const plain = nd.filter(x => !x.r.wl?.trim() && !x.r.vn?.trim());
      for (const name of new Set(nd.flatMap(x => [x.r.wl?.trim(), x.r.vn?.trim()]))) {
        const b = buckets.get(name);
        if (!b || emitted.has(name)) continue;
        emitted.add(name);
        const labels = [...b.labels];
        L.push(applyWikiTpl(wiki.panel, { title: b.names }), wiki.header,
          ...labels.map(label => wlLine(label, 'Stop', b.names)), ...b.rows.map(rowLine),
          ...labels.reverse().map(label => wlLine(label, 'Start', b.names)), '{panel}');
      }
      if (plain.length) L.push(applyWikiTpl(wiki.deploy, gvars), applyWikiTpl(wiki.group, gvars), wiki.header, ...plain.map(rowLine));
    }
  }
  return L.join('\n').replace(/\n+$/, '');
};

export const generateAllWiki = (
  farms: string[],
  mode: 'V' | 'W',
  data: { rt: ReleaseRow[]; su: SitUatRow[]; envs: EnvTable[]; wikiTpl?: Partial<WikiTpl> }
): string => farms.map(n => generateFarmWiki(n, mode, data)).filter(Boolean).join(mode === 'W' ? '\n' : '\n\n');
