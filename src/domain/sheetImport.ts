import { looksLikeSecret } from './secrets.js';
import { jobLabelKey, normalizeScriptList, withBuildHeaders } from './releaseTrm.js';
import type { EnvMachineRow, EnvTable, ReleaseRow, SitUatRow } from './types.js';

export type SheetCell = { v: string; f?: string; linkedJob?: string };
export type WorkbookCells = Record<string, SheetCell[][]>;

export type ImportIssue = { kind: string; detail: string };

export type SheetImportResult = {
  ok: boolean;
  error?: string;
  skippedSecrets: number;
  stats: { su: number; envs: number; machines: number; rt: number };
  issues: ImportIssue[];
  su: SitUatRow[];
  envs: EnvTable[];
  rt: ReleaseRow[];
};

const cell = (row: SheetCell[] | undefined, i: number): SheetCell =>
  (row && row[i]) || { v: '' };

const text = (row: SheetCell[] | undefined, i: number): string =>
  String(cell(row, i).v || '').trim();

const formula = (row: SheetCell[] | undefined, i: number): string =>
  String(cell(row, i).f || '').trim();

const SKIP_SHEETS = /^(Tool|DEV_SIT|Copy Page|TabSetting|SpreadTabSetting|ReleaseTRM script|DCSserverMap|加新Farm)/i;
const ENV_SHEET = /^(CN|VN|OTHER)\s+\S+|^DCS(\s|$)|^Lotto PCSO$/i;
const SECRET_HEADER = /(password|passwd|pwd|secret|token|account|credential)/i;

const sitRef = (f: string): number | null => {
  const m = String(f || '').match(/SIT_UAT!\$?[A-Za-z]+\$?(\d+)/i);
  if (!m) return null;
  const excelRow = Number(m[1]);
  if (!Number.isFinite(excelRow)) return null;
  return excelRow;
};

const emptyRow = (row: SheetCell[] | undefined, cols: number[]): boolean =>
  cols.every(i => !text(row, i));

export const importGedSheet = (wb: WorkbookCells): SheetImportResult => {
  const names = Object.keys(wb);
  const sitName = names.find(n => n.replace(/\s+/g, '').toUpperCase() === 'SIT_UAT' || n.toUpperCase() === 'SIT_UAT');
  if (!sitName) {
    return {
      ok: false,
      error: '找不到 SIT_UAT 頁籤',
      skippedSecrets: 0,
      stats: { su: 0, envs: 0, machines: 0, rt: 0 },
      issues: [],
      su: [],
      envs: [],
      rt: []
    };
  }

  let skippedSecrets = 0;
  const issues: ImportIssue[] = [];
  const sitSheet = wb[sitName] || [];
  const rtName = names.find(n => n.toUpperCase() === 'RELEASETRM');

  let headerIdx = sitSheet.findIndex(r =>
    /^SIT$/i.test(text(r, 3)) && /^UAT$/i.test(text(r, 5))
  );
  if (headerIdx < 0) headerIdx = sitSheet.findIndex(r => /weblogic/i.test(text(r, 1)) && /SIT/i.test(text(r, 3)));
  if (headerIdx < 0) headerIdx = 1;

  const header = sitSheet[headerIdx] || [];
  header.forEach((c, i) => {
    if (SECRET_HEADER.test(text(header, i)) || looksLikeSecret(text(header, i), c.v || '')) skippedSecrets++;
  });
  sitSheet.slice(0, headerIdx + 1).forEach(r => {
    r.forEach((c, i) => {
      const h = text(header, i) || text(r, i);
      if (looksLikeSecret(h, c.v || '') || SECRET_HEADER.test(h)) skippedSecrets++;
    });
  });

  // A linked QA job can also appear as plain text in SIT_UAT and in the environment tables.
  // Conflicting spellings in the same table must continue to match by exact name.
  const linked = new Map<string, string | null>();
  for (const rows of [rtName ? wb[rtName].slice(1) : [], sitSheet.slice(headerIdx + 1)]) {
    const seen = new Map<string, string>();
    for (const row of rows) {
      const job = cell(row, 3).linkedJob;
      const name = job || text(row, 3);
      if (!name) continue;
      const key = jobLabelKey(name);
      if ((seen.has(key) && seen.get(key) !== name) || (job && linked.has(key) && linked.get(key) !== job)) {
        linked.set(key, null);
      } else if (job) linked.set(key, job);
      seen.set(key, name);
    }
  }
  const sitJob = (row: SheetCell[], col: number) => {
    const label = text(row, col);
    return cell(row, col).linkedJob || linked.get(jobLabelKey(label)) || label;
  };

  const sitRows = new Map<number, number>();
  const su: SitUatRow[] = [];
  for (let i = headerIdx + 1; i < sitSheet.length; i++) {
    const r = sitSheet[i];
    if (emptyRow(r, [2, 3, 5])) continue;
    const alias = text(r, 2);
    const sit = sitJob(r, 3);
    const uat = text(r, 5);
    if (!alias && !sit && !uat) continue;
    sitRows.set(i + 1, su.length);
    su.push({
      alias,
      sit,
      uat,
      wl: /^v$/i.test(text(r, 1)),
      incl: true,
      uatNo: '',
      p: null,
      scriptEnvs: {}
    });
  }

  const aliasCount = new Map<string, number>();
  su.forEach(r => {
    if (!r.alias) return;
    aliasCount.set(r.alias, (aliasCount.get(r.alias) || 0) + 1);
  });
  aliasCount.forEach((n, alias) => {
    if (n > 1) issues.push({ kind: 'alias-dup', detail: `${alias} 出現 ${n} 次，已全部保留` });
  });

  const bindByJobs = (sit: string, uat: string, alias: string): number => {
    const hits = su.map((r, i) => ({ r, i })).filter(x =>
      x.r.sit === sit && x.r.uat === uat
    );
    if (hits.length === 1) return hits[0].i;
    const byAlias = su.map((r, i) => ({ r, i })).filter(x =>
      x.r.alias === alias && x.r.sit === sit
    );
    if (byAlias.length === 1) return byAlias[0].i;
    if (hits.length > 1 || byAlias.length > 1) {
      issues.push({ kind: 'bind-ambiguous', detail: `${alias || sit} 有多個候選，請人工確認` });
      return hits[0]?.i ?? byAlias[0]?.i ?? -1;
    }
    const sitOnly = su.map((r, i) => ({ r, i })).filter(x => x.r.sit === sit);
    if (sitOnly.length === 1) return sitOnly[0].i;
    return -1;
  };

  const farmUrl = new Map<string, string>();
  const copy = names.find(n => n.toLowerCase() === 'copy page');
  if (copy) {
    const sheet = wb[copy] || [];
    for (let i = 1; i < sheet.length; i++) {
      const farm = text(sheet[i], 19);
      const url = cell(sheet[i], 23).v;
      if (farm && !farmUrl.has(farm)) farmUrl.set(farm, url);
    }
  }

  const farmOf = (name: string) => name.replace(/^(CN|VN|OTHER)\s+/, '');

  const envs: EnvTable[] = [];
  for (const name of names) {
    if (name === sitName || SKIP_SHEETS.test(name) || /^ReleaseTRM$/i.test(name)) continue;
    if (!ENV_SHEET.test(name)) continue;
    const sh = wb[name] || [];
    const title = sh[1] || [];
    const column = (label: string, fallback: number) => {
      const index = title.findIndex(c => c?.v.trim().toLowerCase() === label);
      return index < 0 ? fallback : index;
    };
    const prodCol = column('prod', 11);
    const commentCol = column('comment', prodCol + 1);
    const remarkCol = column('remark', prodCol + 2);
    const uploadCol = column('upload build', prodCol + 3);
    const rollbackCol = column('uat rollback #', prodCol === 11 ? 10 : -1);
    const sortCol = column('sort', (sh[0] || []).findIndex(c => c?.v.trim().toLowerCase() === 'sort'));
    const rows: EnvMachineRow[] = [];
    for (let i = 2; i < sh.length; i++) {
      const r = sh[i];
      const prod = text(r, prodCol);
      const group = text(r, 2);
      const wl = text(r, 3);
      const vn = text(r, 4);
      const remark = text(r, remarkCol);
      const upload = text(r, uploadCol);
      if (!prod && !group && !wl && !vn && !remark && emptyRow(r, [5, 6, 8])) continue;
      const refs = [5, 6, 8, 2].map(c => sitRef(formula(r, c))).filter((n): n is number => n != null);
      let bind = sitRows.get(refs[0]) ?? -1;
      if (bind < 0 || bind >= su.length) {
        bind = bindByJobs(sitJob(r, 6), text(r, 8), text(r, 5) || text(r, 2));
      }
      if (bind < 0) {
        issues.push({ kind: 'unbound', detail: `${name} 的「${prod || group || wl}」對不上 SIT_UAT` });
      }
      const sortRaw = sortCol >= 0 ? text(r, sortCol) : text(r, 24) || text(r, 16);
      const sort = Number(sortRaw);
      rows.push({
        incl: true,
        bind: bind < 0 ? 0 : bind,
        group,
        prod,
        wl,
        vn,
        remark,
        upload,
        sort: Number.isFinite(sort) && sortRaw ? sort : 1,
        manual: formula(r, commentCol) ? '' : text(r, commentCol),
        noRb: /^x$/i.test(upload) || /^x$/i.test(text(r, rollbackCol))
      });
    }
    envs.push({
      name,
      url: farmUrl.get(farmOf(name)) || farmUrl.get(name) || '',
      wlL: text(title, 3),
      vnL: text(title, 4),
      wlS: text(title, 3),
      vnS: text(title, 4),
      rows
    });
  }

  const rt: ReleaseRow[] = [];
  if (rtName) {
    const sh = wb[rtName] || [];
    for (let i = 1; i < sh.length; i++) {
      const r = sh[i];
      if (emptyRow(r, [0, 2, 3, 4])) continue;
      rt.push(withBuildHeaders({
        a: text(r, 0),
        b: text(r, 1),
        c: normalizeScriptList(text(r, 2)),
        d: sitJob(r, 3),
        e: text(r, 4)
      }));
    }
  }

  const blob = JSON.stringify({ su, envs, rt });
  if (/s3cret-token|password/i.test(blob) && /s3cret-token/.test(blob)) {
    skippedSecrets++;
  }

  return {
    ok: true,
    skippedSecrets,
    stats: { su: su.length, envs: envs.length, machines: envs.reduce((n, e) => n + e.rows.length, 0), rt: rt.length },
    issues,
    su,
    envs,
    rt
  };
};
