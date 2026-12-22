import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { releaseTrmToJira } from '../../src/domain/jiraWiki.js';
import { renderedReleaseRows, wikiReleaseRows } from '../../src/domain/jiraImport.js';
import { fetchReleaseTrm, jiraIssueKey } from '../../src/server/jira.js';
import { clearJiraToken, hasJiraToken, readJiraToken, saveJiraToken } from '../../src/server/jiraCredentials.js';

const rows = [
  { a: 'Farm', b: '', c: '', d: '', e: '' },
  { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' },
  { a: 'DEV A|B', b: '9', c: 'one.sql,two.sql', d: 'SIT DB', e: '10 12' }
];
const html = '<table><tr><td>Unrelated</td></tr></table><table><thead><tr><th colspan="6">Farm</th></tr>'
  + '<tr><th>SIT Job</th><th>SIT 版號（可多組）</th><th>DEV Job</th><th>DEV BUILD #</th><th>Script List</th><th>SIT Latest #</th></tr></thead>'
  + '<tbody><tr><td>SIT DB</td><td>#10<br>#12</td><td><a href="/job">DEV A&#124;B</a></td><td>009</td>'
  + '<td><p>one.sql</p><p>two.sql</p></td><td>99</td></tr></tbody></table>';
const wiki = releaseTrmToJira(rows, 'https://jenkins.example.test/job/');

describe('Jira import', () => {
  it('accepts an issue key or its browse link and rejects foreign origins and unrelated pages', () => {
    expect(jiraIssueKey(' trm-43706 ')).toBe('TRM-43706');
    expect(jiraIssueKey('https://jira.tc-gaming.co/jira/browse/TRM-43706?x=1#comments')).toBe('TRM-43706');
    for (const source of ['', 'TRM-1 and TRM-2', 'https://other.example/jira/browse/TRM-43706', 'http://jira.tc-gaming.co/jira/browse/TRM-3',
      'https://user@jira.tc-gaming.co/jira/browse/TRM-3', 'https://jira.tc-gaming.co/jira/rest/api/2/issue/TRM-5']) {
      expect(() => jiraIssueKey(source)).toThrow();
    }
  });

  it('maps HTML by heading and preserves sections, link labels, scripts and multiple builds', () => {
    expect(renderedReleaseRows(html)).toEqual(rows);
    expect(renderedReleaseRows('<table><tr><td>DEV job</td><td>SIT job</td></tr><tr><td>a</td><td>b</td></tr></table>')).toEqual([]);
    expect(wikiReleaseRows(releaseTrmToJira(rows.slice(0, 2)))).toEqual([]);
    expect(wikiReleaseRows(wiki)).toEqual(rows);
    expect(wikiReleaseRows(wiki.replace('one.sql,two.sql', 'one.sql\\\\ two.sql'))).toEqual(rows);
    const blankHeaders = wiki.replace('DEV BUILD #', ' ').replace('SIT BUILD #', ' ');
    expect(wikiReleaseRows(blankHeaders)).toEqual(rows);
    expect(releaseTrmToJira([{ ...rows[1], b:'', e:'  ' }])).toBe('||DEV job||DEV BUILD #||Script List||SIT job||SIT BUILD #||');
  });

  it('recovers spaces from Jenkins links in both rendered tables and wiki text', () => {
    const target = 'https://ci.example.test/job/SIT%20%20DB/';
    const rendered = html.replace('<td>SIT DB</td>', '<td><a href="' + target + '">SIT DB</a></td>');
    const source = wiki.replace('https://jenkins.example.test/job/SIT%20DB', target);
    expect(renderedReleaseRows(rendered)[2].d).toBe('SIT  DB');
    expect(wikiReleaseRows(source)[2].d).toBe('SIT  DB');
    expect(wikiReleaseRows(source.replace(target, 'https://ci.example.test/job/Other'))[2].d).toBe('SIT DB');
  });

  it('maintains column positions beside a job spanning multiple script rows', () => {
    const table = '<table><tr>' + Object.values(rows[1]).map(title => '<th>' + title + '</th>').join('') + '</tr>'
      + '<tr><td rowspan="2">Build</td><td>5</td><td>one</td><td>SIT A</td><td>1</td></tr>'
      + '<tr><td>6</td><td><pre>two\nthree</pre></td><td>SIT B</td><td>2</td></tr></table>';
    expect(renderedReleaseRows(table)[2]).toEqual({ a:'Build', b:'6', c:'two,three', d:'SIT B', e:'2' });
  });

  it('remaps each repeated header when a section omits Script List', () => {
    const full = Object.values(rows[1]);
    const compact = ['DEV job', 'DEV BUILD #', 'SIT job', 'SIT BUILD #', 'SIT Latest #', ''];
    const cells = [full, ['Build A', '1', 'a.sql', 'SIT A', '2'],
      compact, ['Build B', '3', 'SIT B', '4 5', '5', ''],
      full, ['Build C', '6', 'c.sql', 'SIT C', '7']];
    const table = '<table>' + cells.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</table>';
    expect(renderedReleaseRows(table)).toEqual([
      rows[1], { a:'Build A', b:'1', c:'a.sql', d:'SIT A', e:'2' },
      rows[1], { a:'Build B', b:'3', c:'', d:'SIT B', e:'4 5' },
      rows[1], { a:'Build C', b:'6', c:'c.sql', d:'SIT C', e:'7' }
    ]);
  });

  it('reads the description first and does not request comments if it matches', async () => {
    for (const response of [{ renderedFields: { description: html } }, { fields: { description: wiki } }]) {
      const get = vi.fn().mockResolvedValue(response);
      expect(await fetchReleaseTrm('TRM-1', 'fixture', get)).toEqual({ key:'TRM-1', rt:rows, location:'工單描述' });
      expect(get).toHaveBeenCalledTimes(1);
      expect(get.mock.calls[0][0].href).toBe('https://jira.tc-gaming.co/jira/rest/api/2/issue/TRM-1?fields=description&expand=renderedFields');
    }
  });

  it('looks for the latest usable comment across pages and reports a missing table', async () => {
    const get = vi.fn().mockResolvedValueOnce({}).mockResolvedValueOnce({ total:2, comments:[{ body:'Hi' }] })
      .mockResolvedValueOnce({ total:2, comments:[{ renderedBody:html }] });
    expect(await fetchReleaseTrm('TRM-4', 'fixture', get)).toMatchObject({ rt:rows, location:'工單留言' });
    expect(get.mock.calls[1][0].searchParams.get('orderBy')).toBe('-created');
    expect(get.mock.calls[2][0].searchParams.get('startAt')).toBe('1');
    await expect(fetchReleaseTrm('TRM-3', 'fixture', vi.fn().mockResolvedValue({}))).rejects.toMatchObject({ status:422 });
  });
});

afterEach(() => vi.unstubAllEnvs());
it.skipIf(process.platform !== 'win32')('persists, replaces and clears a Jira Token under the Windows account', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'ged-jira-cred-'));
  const dir = path.join(tmp, 'GED_Versioning_tools');
  vi.stubEnv('APPDATA', tmp);
  try {
    expect(hasJiraToken()).toBe(false);
    for (const token of [randomUUID(), randomUUID()]) {
      saveJiraToken(token);
      expect(hasJiraToken()).toBe(true);
      const saved = readFileSync(path.join(dir, 'jira.cred.json'), 'utf8');
      expect(saved).not.toContain(token);
      expect(saved).not.toContain(Buffer.from(token).toString('base64'));
      expect(readJiraToken()).toBe(token);
    }
    clearJiraToken();
    expect(hasJiraToken()).toBe(false);
  } finally {
    clearJiraToken();
    rmdirSync(dir);
    rmdirSync(tmp);
  }
});
