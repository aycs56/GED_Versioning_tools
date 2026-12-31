import { hasScript, isDbSitRow, isHeaderRow, isSectionRow, lastBuildNumber } from './releaseTrm.js';
import type { GapResult, ReleaseRow, SitUatRow } from './types.js';
import { parseFolderJobs } from './uatJobs.js';

const rtMap = (rt: ReleaseRow[]) => {
  const m = new Map<string, ReleaseRow>();
  for (const r of rt) {
    if (isHeaderRow(r) || isSectionRow(r)) continue;
    const k = (r.d || '').trim();
    if (k) m.set(k, r);
  }
  return m;
};

export const collectGaps = (input: {
  rt: ReleaseRow[];
  su: SitUatRow[];
  credOk: boolean;
}): GapResult => {
  const block: GapResult['block'] = [];
  const warn: GapResult['warn'] = [];
  const map = rtMap(input.rt);
  input.su.forEach((row, i) => {
    if (row.incl === false) return;
    const matched = map.get((row.sit || '').trim());
    const ver = matched ? lastBuildNumber(matched.e) : '';
    const script = matched && hasScript(matched.c) ? matched.c.trim() : '';
    const hasReleaseData = !!matched && !!((matched.b || '').trim() || (matched.e || '').trim() || script);
    const has = !!ver;
    const label = (row.alias || '').trim() || (row.sit || '').trim() || ('第 ' + (i + 2) + ' 列');
    // Job names alone are template data, not an incomplete release.
    if (isDbSitRow(row) && hasReleaseData) {
      if (script && !ver) block.push({ i, kind: 'dbver', t: label + '：DB 有腳本但無版本號（阻擋）' });
      else if (!script) block.push({ i, kind: 'dbscript', t: label + '：DB 類無腳本（阻擋）' });
    }
    if (!has) return;
    const folder = (row.uat || '').includes('/');
    if (!folder && !(row.alias || '').trim()) block.push({ i, kind: 'alias', t: label + '：別稱為空' });
    if (!(row.uat || '').trim() || /^\(待填/.test(row.uat)) block.push({ i, kind: 'uatjob', t: label + '：UAT job 為空' });
    else if (folder && !parseFolderJobs(row.uat)) block.push({ i, kind:'uatjob', t:label + '：請填寫「目錄/Upload」或「目錄/Upload;目錄/Deployment」。' });
    const uatNo = (row.uatNo || '').trim() || (row.p ? String(row.p.uat) : '');
    if (!uatNo && !row.p) warn.push({ i, kind: 'uatno', t: label + '：尚未有 UAT No.（可推送）' });
  });
  if (!input.credOk) block.push({ i: -1, kind: 'cred', t: 'Jenkins 憑證未設定（阻擋推送）' });
  return { block, warn, total: block.length + warn.length };
};
