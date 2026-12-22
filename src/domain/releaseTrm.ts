import type { ReleaseRow } from './types.js';

// Only use the collapsed form for comparison. Jenkins treats internal spaces as part of the name.
export const jobLabelKey = (name: string): string => name.trim().replace(/[ \u00a0]+/g, ' ');

export function linkedJobName(label: string, href?: string): string | undefined {
  if (!label || !href) return;
  try {
    const url = new URL(href);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return;
    const segment = url.pathname.match(/\/job\/([^/]+)\/?$/)?.[1];
    if (!segment) return;
    const name = decodeURIComponent(segment);
    if (name !== name.trim() || /[/\\\x00-\x1f\x7f]/.test(name)) return;
    // Never import the host or substitute an unrelated job for the displayed name.
    if (jobLabelKey(name) === jobLabelKey(label)) return name;
  } catch { /* Keep the cell text for invalid URLs or percent escapes. */ }
}

export const normalizeScriptList = (value: string): string => {
  if (!/[\r\n]/.test(value)) return value;
  return value.split(/[,\r\n]+/).map(part => part.trim()).filter(Boolean).join(',');
};

export const normalizeBuildCell = (value: string): string => {
  const parts = String(value || '')
    .replace(/\u3000/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(token => {
      const t = token.replace(/^#/, '');
      if (/^\d+\.0+$/.test(t)) return String(parseInt(t, 10));
      if (/^\d+$/.test(t)) return t.replace(/^0+(?=\d)/, '') || '0';
      return token;
    });
  return parts.join(' ');
};

export const lastBuildNumber = (value: string): string => {
  const normalized = normalizeBuildCell(value);
  const tokens = normalized.split(/\s+/).filter(Boolean);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i].replace(/^#/, '');
    if (/^\d+$/.test(t)) return t;
    const m = t.match(/\d+/g);
    if (m) return m[m.length - 1];
  }
  return '';
};

export const isHeaderRow = (row: ReleaseRow): boolean => (row.a || '').trim() === 'DEV job';

export const releaseHeader: ReleaseRow = { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' };
export const withBuildHeaders = (row: ReleaseRow): ReleaseRow => isHeaderRow(row)
  ? { ...row, b: row.b?.trim() || releaseHeader.b, e: row.e?.trim() || releaseHeader.e } : row;

export const isSectionRow = (row: ReleaseRow): boolean =>
  !!row.a && !isHeaderRow(row) && !row.b && !row.c && !row.d && !row.e;

export const hasScript = (script: string): boolean => {
  const t = String(script || '').trim();
  return t !== '' && t.toUpperCase() !== 'N/A';
};

export const isDbToken = (value: string): boolean =>
  /(^|[^A-Za-z])DB([^A-Za-z]|$)/i.test(value || '');

export const isDbReleaseRow = (row: ReleaseRow): boolean =>
  [row.a, row.d].some(isDbToken);

export const isDbSitRow = (row: { alias: string; sit: string; uat: string }): boolean =>
  [row.alias, row.sit, row.uat].some(isDbToken);
