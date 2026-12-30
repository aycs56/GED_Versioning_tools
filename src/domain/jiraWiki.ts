import { isHeaderRow, normalizeScriptList, withBuildHeaders } from './releaseTrm.js';
import type { ReleaseRow, ReleaseTrmJenkins } from './types.js';

export const readReleaseTrmJenkins = (value: unknown): ReleaseTrmJenkins | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const { dev, sit, uat, uatProbeJob, sitProbeJob } = value as Partial<ReleaseTrmJenkins>;
  if (typeof dev !== 'string' || typeof sit !== 'string') return undefined;
  const withoutCredentials = (text: string): string => {
    try {
      const url = new URL(text);
      if (url.username || url.password) return '';
    } catch { /* Keep unfinished input in the saved workspace. */ }
    return text;
  };
  const settings: ReleaseTrmJenkins = { dev: withoutCredentials(dev), sit: withoutCredentials(sit) };
  if (typeof uat === 'string') settings.uat = withoutCredentials(uat);
  if (typeof uatProbeJob === 'string') settings.uatProbeJob = withoutCredentials(uatProbeJob);
  if (typeof sitProbeJob === 'string') settings.sitProbeJob = withoutCredentials(sitProbeJob);
  return settings;
};

const cell = (value: unknown): string => {
  const s = String(value == null ? '' : value).replace(/\r/g, '').trim();
  return s ? s.replace(/\|/g, '\\|').replace(/\n/g, '\\\\ ') : ' ';
};

export const releaseTrmToJira = (rows: ReleaseRow[], jobBase = ''): string => {
  const job = (value: string): string => {
    const name = String(value || '').trim();
    return name && jobBase ? '[' + cell(name).replace(/[\[\]]/g, '\\$&') + '|' + jobBase + encodeURIComponent(name) + ']' : cell(value);
  };
  const lines: string[] = [];
  for (const source of rows) {
    const row = withBuildHeaders(source);
    // F is calculated from E, so empty B-E also guarantees empty F.
    const heading = isHeaderRow(row) || (!!row.a.trim() && [row.b, row.c, row.d, row.e].every(v => !v.trim()));
    const cells = [row.a, row.b, normalizeScriptList(row.c), row.d, row.e].map(cell);
    if (!heading) { cells[0] = job(row.a); cells[3] = job(row.d); }
    lines.push(heading ? '||' + cells.join('||') + '||' : '|' + cells.join('|') + '|');
  }
  return lines.join('\n');
};
