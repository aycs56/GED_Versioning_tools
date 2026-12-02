import { isHeaderRow } from './releaseTrm.js';
import type { ReleaseRow } from './types.js';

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
  for (const row of rows) {
    // F is calculated from E, so empty B-E also guarantees empty F.
    const heading = isHeaderRow(row) || (!!row.a.trim() && [row.b, row.c, row.d, row.e].every(v => !v.trim()));
    const cells = [row.a, row.b, row.c, row.d, row.e].map(cell);
    if (!heading) { cells[0] = job(row.a); cells[3] = job(row.d); }
    lines.push(heading ? '||' + cells.join('||') + '||' : '|' + cells.join('|') + '|');
  }
  return lines.join('\n');
};
