import { describe, expect, it } from 'vitest';
import { releaseTrmToJira } from '../../src/domain/jiraWiki.js';

describe('releaseTrmToJira', () => {
  it('starts directly from table content and uses header markup for DEV job rows', () => {
    const text = releaseTrmToJira([
      { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' },
      { a: 'DEV-210 LGS', b: '74', c: 'N/A', d: 'TCG SIT - 10 LGS Deployment', e: '76' }
    ]);
    const lines = text.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('||DEV job||DEV BUILD #||Script List||SIT job||SIT BUILD #||');
    expect(lines[1].startsWith('|')).toBe(true);
    expect(lines[1]).toContain('76');
    expect(releaseTrmToJira([])).toBe('');
  });

  it('escapes pipes and keeps a space for empty cells', () => {
    const text = releaseTrmToJira([{ a: 'a|b', b: '', c: '', d: '', e: '' }]);
    expect(text).toContain('a\\|b');
    expect(text).toMatch(/\| \|/);
  });

  it('links A and D jobs using the supplied base while preserving headers and sections', () => {
    const text = releaseTrmToJira([
      { a: 'B/F_DCS', b: '', c: '', d: '', e: '' },
      { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' },
      { a: 'DEV-025 Draw Center V2 Patch DB', b: '112', c: 'a.lst', d: 'SIT - Draw Center', e: '61 64' },
      { a: '', b: '', c: 'N/A', d: 'Custom Job', e: '' }
    ], 'https://jenkins-dev.example.test/job/');
    expect(text.split('\n')).toEqual([
      '||B/F_DCS|| || || || ||',
      '||DEV job||DEV BUILD #||Script List||SIT job||SIT BUILD #||',
      '|[DEV-025 Draw Center V2 Patch DB|https://jenkins-dev.example.test/job/DEV-025%20Draw%20Center%20V2%20Patch%20DB]|112|a.lst|[SIT - Draw Center|https://jenkins-dev.example.test/job/SIT%20-%20Draw%20Center]|61 64|',
      '| | |N/A|[Custom Job|https://jenkins-dev.example.test/job/Custom%20Job]| |'
    ]);
  });

  it('encodes job paths and escapes wiki labels without escaping the link separator', () => {
    const text = releaseTrmToJira([{ a: '  工作 [A]|B/#?  ', b: '1|2', c: 'one\ntwo', d: '', e: '' }], 'https://jenkins-dev.example.test/job/');
    expect(text).toContain('[工作 \\[A\\]\\|B/#?|https://jenkins-dev.example.test/job/%E5%B7%A5%E4%BD%9C%20%5BA%5D%7CB%2F%23%3F]');
    expect(text).toContain('|1\\|2|one,two| | |');
  });

  it('normalizes only script separators, keeping line breaks in other columns', () => {
    const text = releaseTrmToJira([{a:'DEV',b:'1\n2',c:'a.lst,\r\n b.lst\r\r\n,c.lst\n',d:'SIT',e:'3\n4'}]);
    expect(text).toBe('|DEV|1\\\\ 2|a.lst,b.lst,c.lst|SIT|3\\\\ 4|');
  });

  it.each(['B/F_DCS', 'B_CN/SEA', 'B_VN', 'F_CN/SEA/VN/PH', 'B/F_ICS/CBS/Mini', 'Jenkins02 IM', 'Else', 'Future section'])('uses Jira header markup for section %s', name => {
    expect(releaseTrmToJira([{ a: name, b: '', c: '', d: '', e: '' }], 'https://jenkins-dev.example.test/job/'))
      .toBe('||' + name + '|| || || || ||');
  });

  it('treats whitespace as empty but does not turn completely blank rows into headings', () => {
    expect(releaseTrmToJira([{ a: 'Else', b: ' ', c: '\t', d: '　', e: '\n' }])).toBe('||Else|| || || || ||');
    expect(releaseTrmToJira([{ a: ' ', b: '', c: '', d: '', e: '' }])).toBe('| | | | | |');
  });

  it('keeps a row as data if any field from B through E contains a value', () => {
    for (const key of ['b', 'c', 'd', 'e']) {
      const row = { a: 'Else', b: '', c: '', d: '', e: '', [key]: '0' };
      expect(releaseTrmToJira([row], 'https://jenkins-dev.example.test/job/')).toMatch(/^\|\[Else\|/);
    }
  });
});
