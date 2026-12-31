import { describe, expect, it } from 'vitest';
import { prodBuildReport } from '../../src/domain/jiraImport.js';
import { DEFAULT_WIKI_TPL, applyWikiTpl } from '../../src/domain/output.js';

const header = DEFAULT_WIKI_TPL.header;
const htmlTable = (rows: string[][]) => '<table>' + rows.map(cells =>
  '<tr>' + cells.map(value => '<td>' + value + '</td>').join('') + '</tr>').join('') + '</table>';

describe('current Jira deployment tables', () => {
  it('checks every deployment panel, counts space-only cells and ignores only exact skip remarks', () => {
    const headings = header.slice(2,-2).split('||');
    const row = (name: string, build: string, remark = '') =>
      [name,'Y','38','13','14','skip','34',build,remark];
    const html = htmlTable([['Other','Table'],['Unrelated','']]) +
      htmlTable([headings, row('Weblogic Stop','128 134'), row('TCG LGW VN02-A Deploy','&nbsp;<br>', 'Upload/ Release')]) +
      htmlTable([headings, row('TCG LGW VN02-B Deploy','<p>\u200b</p>'), row('Weblogic Start','130')]) +
      htmlTable([['FrontCN.FarmS2'], headings, row('<s>Lotto B2B H5 Deploy</s>','','skip'),
        row('<del>Lotto B2C H5 v2 Deployment</del>','', ' <em>SkIp</em>&nbsp;')]);
    expect(prodBuildReport(html, header+'\n|Wrong snapshot|Y|1|2|3| |4| | |')).toEqual({
      checked:4, skipped:2, missing:['TCG LGW VN02-A Deploy','TCG LGW VN02-B Deploy'], missingSections:['','']
    });
  });

  it('remaps repeated headers and keeps every occurrence, including struck out names without skip', () => {
    const html = htmlTable([
      ['PROD BUILD&nbsp;#','Remark #','SubSystem','Upload BUILD #'],
      ['','do not skip','<a href="/x">Same</a>','10'],
      ['0','','Present',''],
      ['SubSystem','PROD BUILD #','Remark #'],
      ['<s>Same</s>','','skipped'],['Weblogic','X',''],['','','']
    ]);
    expect(prodBuildReport(html,'')).toEqual({checked:4, skipped:0, missing:['Same','Same'], missingSections:['','']});
  });

  it('falls back to the current wiki description including panels, links and escaped pipes', () => {
    const row = applyWikiTpl(DEFAULT_WIKI_TPL.row, { prod:'[Deploy|https://example.test/]', comment:'a\\|b', upload:'8', remark:'Upload/ Release' });
    const wiki = ['** ||Group||', header, row, '| -H5-|Y|1|2|3| | | | *SKIP* |',
      '** {panel:title=Deployment B Start}', header, '|Start|Y|X|X|X| |X|128 134| |',
      '|Stop|Y|X|X|X| |X|| |','{panel}'].join('\r\n');
    expect(prodBuildReport('<p>Title</p>', wiki)).toEqual({checked:3, skipped:1, missing:['Deploy','Stop'], missingSections:['Group','B']});
  });

  it('uses the Jira panel or list title for each omitted job without borrowing the previous title', () => {
    const labels = ['SubSystem','PROD BUILD #','Remark #'];
    const table = htmlTable([labels,['A','',''],['B','','skip'],['C','','']]);
    const html = '<div class="panel"><div class="panelHeader"><b>Deployment <span>S2-LGS-VN02-A</span> Start</b></div>'+
      '<div class="panelContent"><div class="table-wrap">'+table+'</div></div></div>'+
      '<ul><li>Deployment FrontCN.FarmS2 Start<ul><li>'+table+'</li></ul></li></ul>'+table;
    expect(prodBuildReport(html,'')).toEqual({
      checked:6, skipped:3, missing:['A','C','A','C','A','C'],
      missingSections:['S2-LGS-VN02-A','S2-LGS-VN02-A','FrontCN.FarmS2','FrontCN.FarmS2','','']
    });
  });

  it('only fills absent HTML titles from a matching wiki report, preserving the rendered title', () => {
    const table = htmlTable([['SubSystem','PROD BUILD #'],['Job','','']]);
    const html = '<p>Deployment First Start</p>'+table+table;
    const wiki = ['** {panel:title=Deployment Other Start}', '||SubSystem||PROD BUILD #||','|Job| |','{panel}',
      '* Deployment Second Start','** ||Group||','||SubSystem||PROD BUILD #||','|Job| |'].join('\n');
    expect(prodBuildReport(html,wiki)?.missingSections).toEqual(['First','Second']);
    expect(prodBuildReport(html,wiki.replace('|Job|','|Different|'))?.missingSections).toEqual(['First','']);
    expect(prodBuildReport('', wiki+'\n\n||SubSystem||PROD BUILD #||\n|Orphan| |')?.missingSections)
      .toEqual(['Other','Second','']);
  });

  it('distinguishes a skipped-only table, a complete table and no readable data', () => {
    expect(prodBuildReport('', '||SubSystem||PROD BUILD #||Remark #||\n|A| | skip |'))
      .toEqual({checked:0,skipped:1,missing:[],missingSections:[]});
    expect(prodBuildReport('', '||SubSystem||PROD BUILD #||\n|A|43|'))
      .toEqual({checked:1,skipped:0,missing:[],missingSections:[]});
    for (const text of ['', header, '||SubSystem||Upload BUILD #||\n|A|123|']) {
      expect(prodBuildReport('',text)).toBeNull();
    }
  });
});
