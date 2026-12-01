import { farmOf } from './envName.js';
import { hasScript, isHeaderRow, isSectionRow, lastBuildNumber } from './releaseTrm.js';
import type { EnvTable, ReleaseRow, SitUatRow } from './types.js';

const HEADER = '||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||';
const gkey = (g: string) => (/Front|TAC/.test(g) ? 10 : /IMS/.test(g) ? 20 : /CBS/.test(g) ? 30 : 1);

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
};

const rowsOfFarm = (farm: string, rt: ReleaseRow[], su: SitUatRow[], envs: EnvTable[]): FarmRow[] => {
  const map = rtMap(rt);
  const out: FarmRow[] = [];
  for (const e of envs.filter(x => farmOf(x.name) === farm)) {
    for (const r of e.rows) {
      const row = su[r.bind];
      if (!row || row.incl === false) continue;
      const matched = map.get((row.sit || '').trim());
      const ver = matched ? lastBuildNumber(matched.e) : '';
      if (!ver) continue;
      const script = matched && hasScript(matched.c) ? matched.c.trim() : '';
      const st = (row.scriptEnvs[farm] || '').trim();
      if (script && !st) continue;
      out.push({
        tab: e.name,
        e,
        r,
        sit: ver,
        rb: r.noRb ? 'X' : (row.p ? row.p.rb : '?'),
        uat: uatNoOf(row) || '?',
        comment: script ? st : r.manual,
        db: /DB/.test(r.prod) && !r.wl && !r.vn
      });
    }
  }
  return out;
};

const rowLine = (x: FarmRow) => `| ${x.r.prod}| Y| ${x.sit}| ${x.rb}| ${x.uat}| ${x.comment}| ${x.r.upload}| | ${x.r.remark}|`;
const wlLine = (label: string, kind: string, names: string) => `|${label} ${kind}|Y|X|X|X|${names}|X| | |`;

export const generateFarmWiki = (
  farm: string,
  mode: 'V' | 'W',
  data: { rt: ReleaseRow[]; su: SitUatRow[]; envs: EnvTable[] }
): string => {
  const { rt, su, envs } = data;
  const rows = rowsOfFarm(farm, rt, su, envs);
  if (!rows.length) return '';
  const urlRaw = (envs.find(e => farmOf(e.name) === farm && (e.url || '').trim()) || { url: '' }).url;
  const url = (urlRaw || '').trim() || '(未設定)';
  const groups: Record<string, FarmRow[]> = {};
  for (const x of rows) (groups[x.r.group] = groups[x.r.group] || []).push(x);
  const keys = Object.keys(groups).sort((a, b) => gkey(a) - gkey(b) || a.localeCompare(b));
  const e0 = envs.find(e => farmOf(e.name) === farm);
  const L = [`* Execute on ${farm} Jenkins（${url}）`, ''];
  for (const g of keys) {
    const rs = groups[g];
    const db = rs.filter(x => x.db);
    const nd = rs.filter(x => !x.db);
    if (db.length) L.push(`* Deployment ${g} DB Start`, `** ||${g}||`, HEADER, ...db.map(rowLine), '');
    if (!nd.length) continue;
    if (mode === 'V') {
      const w = [...new Set(nd.map(x => x.r.wl).filter(Boolean))].join(',');
      const v = [...new Set(nd.map(x => x.r.vn).filter(Boolean))].join(',');
      L.push(`* Deployment ${g} Start`, `** ||${g}||`, HEADER);
      if (w) L.push(wlLine(e0?.wlL || '', 'Stop', w));
      if (v) L.push(wlLine(e0?.vnL || '', 'Stop', v));
      L.push(...nd.map(rowLine));
      if (v) L.push(wlLine(e0?.vnL || '', 'Start', v));
      if (w) L.push(wlLine(e0?.wlL || '', 'Start', w));
      L.push('');
    } else {
      const plain = nd.filter(x => !x.r.wl && !x.r.vn);
      const buckets = new Map<string, { label: string; names: string[]; rows: FarmRow[]; seen: Set<string> }>();
      const addTo = (lb: string, machine: string, row: FarmRow) => {
        const key = (lb || '').trim() || '(未設定標籤)';
        const b = buckets.get(key) || { label: key, names: [], rows: [], seen: new Set<string>() };
        if (machine && !b.names.includes(machine)) b.names.push(machine);
        const id = row.tab + '|' + row.r.prod + '|' + row.r.wl + '|' + row.r.vn + '|' + row.sit;
        if (!b.seen.has(id)) { b.seen.add(id); b.rows.push(row); }
        buckets.set(key, b);
      };
      for (const x of nd) {
        const e = envs.find(ev => ev.name === x.tab) || e0;
        if (x.r.wl) addTo(e?.wlS || '', x.r.wl, x);
        if (x.r.vn) addTo(e?.vnS || '', x.r.vn, x);
      }
      for (const b of buckets.values()) {
        const names = b.names.join(',');
        const title = b.names.length === 1 ? b.names[0] : b.label;
        L.push(`** {panel:title=Deployment ${title} Start}`, HEADER, wlLine(b.label, 'Stop', names), ...b.rows.map(rowLine), wlLine(b.label, 'Start', names), '{panel}');
      }
      if (plain.length) L.push(`* Deployment ${g} Start`, `** ||${g}||`, HEADER, ...plain.map(rowLine));
      L.push('');
    }
  }
  return L.join('\n').replace(/\n+$/, '');
};

export const generateAllWiki = (
  farms: string[],
  mode: 'V' | 'W',
  data: { rt: ReleaseRow[]; su: SitUatRow[]; envs: EnvTable[] }
): string => farms.map(n => generateFarmWiki(n, mode, data)).filter(Boolean).join('\n\n');
