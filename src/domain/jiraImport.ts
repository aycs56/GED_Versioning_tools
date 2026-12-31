import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import { isHeaderRow, isSectionRow, linkedJobName, normalizeBuildCell, normalizeScriptList, releaseHeader } from './releaseTrm.js';
import type { ReleaseRow } from './types.js';

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;
const columnNames = [/^devjob$/, /^dev(build(no|number)?|版號|版本號)$/, /^script(list|清單)$/, /^sitjob$/, /^sit(build(no|number)?|版號|版本號)$/];
const normalizeLabel = (value: string) => value.toLowerCase().replace(/[（(].*?[)）]/g, '').replace(/[\s#.*_-]/g, '');
const section = (a: string): ReleaseRow => ({ a, b: '', c: '', d: '', e: '' });

function tableRows(cells: string[][]): ReleaseRow[] {
  const rows: ReleaseRow[] = [];
  let columns: number[] | undefined;
  for (const row of cells) {
    const labels = row.map(normalizeLabel);
    // Earlier templates left B and E blank even in the repeated header rows.
    if (row.length >= 5 && labels[0] === 'devjob' && labels[2] === 'scriptlist' && labels[3] === 'sitjob') {
      labels[1] ||= 'devbuild';
      labels[4] ||= 'sitbuild';
    }
    const indices = columnNames.map(name => labels.findIndex(label => name.test(label)));
    // Some sections omit Script List and move the SIT columns one place to the left.
    const [devJob, devBuild, , sitJob, sitBuild] = indices;
    if ([devJob, devBuild, sitJob, sitBuild].every(i => i >= 0)) {
      columns = indices;
      rows.push({ ...releaseHeader });
      continue;
    }
    if (row[0] && row.slice(1).every(value => !value)) {
      rows.push(section(row[0]));
      continue;
    }
    if (!columns) continue;
    const [a, b, c, d, e] = columns.map(i => i < 0 ? '' : row[i] || '');
    if (a || d) rows.push({ a, b: normalizeBuildCell(b), c: normalizeScriptList(c), d, e: normalizeBuildCell(e) });
  }
  return rows.some(row => !isHeaderRow(row) && !isSectionRow(row)) ? rows : [];
}

function elements(node: Node, name: string): Element[] {
  if ('tagName' in node && node.tagName === name) return [node];
  return 'childNodes' in node ? node.childNodes.flatMap(child => elements(child, name)) : [];
}

function cellText(node: Node, preformatted = false): string {
  if (node.nodeName === '#text' && 'value' in node) return preformatted ? node.value : node.value.replace(/[\t\n\r ]+/g, ' ');
  if (!('tagName' in node) || ['script', 'style', 'table'].includes(node.tagName)) return '';
  if (node.tagName === 'br') return '\n';
  const content = node.childNodes.map(child => cellText(child, preformatted || node.tagName === 'pre')).join('');
  if (node.tagName === 'a') return linkedJobName(content, node.attrs.find(a => a.name === 'href')?.value) ?? content;
  return ['p', 'div', 'li', 'pre'].includes(node.tagName) ? '\n' + content + '\n' : content;
}

function renderedTables(html: string): string[][][] {
  return elements(parseFragment(html), 'table').map(table => {
    const rows: string[][] = [];
    const spans = new Map<number, { value: string; through: number }>();
    for (const tr of elements(table, 'tr')) {
      const values: string[] = [];
      for (const [index, span] of spans) {
        if (rows.length <= span.through) values[index] = span.value;
        else spans.delete(index);
      }
      let col = 0;
      for (const td of tr.childNodes) {
        if (!('tagName' in td) || (td.tagName !== 'td' && td.tagName !== 'th')) continue;
        while (col in values) col++;
        const value = cellText(td).replace(/\u00a0/g, ' ').split('\n').map(line => line.trim()).filter(Boolean).join('\n');
        const size = (attr: string) => Math.max(1, Math.min(1000, parseInt(td.attrs.find(a => a.name === attr)?.value || '1', 10) || 1));
        const width = size('colspan'), height = size('rowspan');
        for (let offset = 0; offset < width; offset++) {
          values[col] = offset ? '' : value;
          if (height > 1) spans.set(col, { value: values[col], through: rows.length + height - 1 });
          col++;
        }
      }
      rows.push(values);
    }
    return rows;
  });
}

// Jira Server also returns the editable wiki text when a field has no rendered HTML.
function wikiTables(wiki: string): string[][][] {
  const tables: string[][][] = [];
  let rows: string[][] = [];
  for (const line of wiki.split(/\r?\n/)) {
    const text = line.trim();
    if (!text.startsWith('|') || !text.endsWith('|')) {
      if (rows.length) tables.push(rows);
      rows = [];
      continue;
    }
    const sep = text.startsWith('||') && text.endsWith('||') ? '||' : '|';
    const cells = text.slice(sep.length, -sep.length)
      .replace(/\[((?:\\.|[^\]\\|])+)\|(https?:\/\/[^\]\s]+)\]/gi,
        (_, label: string, href: string) => linkedJobName(label, href) ?? label)
      .split(sep === '||' ? /(?<!\\)\|\|/ : /(?<!\\)\|/)
      .map(value => value.replace(/\\\\ ?/g, '\n').replace(/\\([|[\]])/g, '$1').trim());
    rows.push(cells);
  }
  if (rows.length) tables.push(rows);
  return tables;
}

export function renderedReleaseRows(html: string): ReleaseRow[] {
  return renderedTables(html).flatMap(tableRows);
}

export function wikiReleaseRows(wiki: string): ReleaseRow[] {
  return wikiTables(wiki).flatMap(tableRows);
}

function checkProdTables(tables: string[][][], wiki = false) {
  const missing: string[] = [];
  let checked = 0, skipped = 0;
  for (const rows of tables) {
    let columns: { name: number; build: number; remark: number } | undefined;
    for (const row of rows) {
      const cells = row.map(value => {
        const text = value.replace(/[\u200b\ufeff]/g, '').trim();
        return wiki ? text.replace(/\{color(?::[^}]*)?\}/gi, '').replace(/&nbsp;/gi, ' ')
          .trim().replace(/^([*_+-])(.+)\1$/, '$2').trim() : text;
      });
      const labels = cells.map(normalizeLabel);
      const name = labels.indexOf('subsystem'), build = labels.indexOf('prodbuild');
      if (name >= 0 && build >= 0) {
        columns = { name, build, remark: labels.indexOf('remark') };
        continue;
      }
      // A group title can precede a repeated header in the same Jira table.
      if (!columns || cells.length < 2 || !cells.some(Boolean)) continue;
      if (cells[columns.remark]?.toLowerCase() === 'skip') {
        skipped++;
        continue;
      }
      checked++;
      if (!cells[columns.build]) missing.push(cells[columns.name] || '（未填 SubSystem）');
    }
  }
  return checked || skipped ? { checked, skipped, missing } : null;
}

export function prodBuildReport(html: string, wiki: string) {
  // Both fields describe the same issue. Never count the two representations twice.
  return (html && checkProdTables(renderedTables(html))) || checkProdTables(wikiTables(wiki), true);
}
