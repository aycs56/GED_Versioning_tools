import { isHeaderRow } from './releaseTrm.js';
import type { ReleaseRow } from './types.js';

const cell = (value: unknown): string => {
  const s = String(value == null ? '' : value).replace(/\r/g, '').trim();
  return s ? s.replace(/\|/g, '\\|').replace(/\n/g, '\\\\ ') : ' ';
};

export const releaseTrmToJira = (jiraSrc: string, rows: ReleaseRow[]): string => {
  const lines = ['||' + [jiraSrc, '', '', '', ''].map(cell).join('||') + '||'];
  for (const row of rows) {
    const cells = [row.a, row.b, row.c, row.d, row.e].map(cell);
    lines.push(isHeaderRow(row) ? '||' + cells.join('||') + '||' : '|' + cells.join('|') + '|');
  }
  return lines.join('\n');
};
