import { describe, expect, it } from 'vitest';
import { generateAllWiki, generateFarmWiki } from '../../src/domain/output.js';
import { prodBuildReport } from '../../src/domain/jiraImport.js';
import { loadDocument, saveDocument } from '../../src/domain/schema.js';
import type { EnvTable, ReleaseRow, SitUatRow } from '../../src/domain/types.js';

const outputFixture = () => {
  const rt: ReleaseRow[] = [{ a: 'DEV Service', b: '10', c: 'N/A', d: 'SIT Service', e: '20' }];
  const su: SitUatRow[] = [{ alias: 'Service', sit: 'SIT Service', uat: 'UAT Service', wl: true, incl: true,
    uatNo: '30', rollbackNo: '29', p: null, scriptEnvs: {} }];
  const machine = (prod: string, wl: string, vn = ''): EnvTable['rows'][number] => ({ bind: 0, group: 'Service.Farm1',
    prod, wl, vn, remark: '', upload: '', sort: 1, manual: '', noRb: false });
  const envs: EnvTable[] = [{ name: 'CN Farm1', url: 'https://jenkins.example.test/', wlL: 'General WL', vnL: 'General VN',
    wlS: 'Shared WL', vnS: 'Shared VN', rows: [machine('Service A', 'Machine-A'), machine('Service B', 'Machine-A'), machine('Service C', 'Machine-B')] }];
  return { rt, su, envs, machine };
};

const panelsOf = (text: string) => [...text.matchAll(/\*\* \{panel:title=Deployment ([^\n]+) Start\}\n([\s\S]*?)\n\{panel\}/g)]
  .map(m => ({ title: m[1], body: m[2] }));

describe('generateFarmWiki', () => {
  it.each(['V','W'] as const)('checks PROD cells in %s Jira output including Weblogic rows', mode => {
    const data = outputFixture();
    data.envs[0].rows[1].remark = 'skip';
    const wiki = generateFarmWiki('Farm1', mode, data);
    const report = prodBuildReport('', wiki);
    expect(report?.skipped).toBe(1);
    expect(report?.missingSections).toEqual(mode === 'V'
      ? Array(4).fill('Service.Farm1')
      : ['Machine-A','Machine-A','Machine-A','Machine-B','Machine-B','Machine-B']);
    expect(report?.missing).toEqual(mode === 'V'
      ? ['General WL Stop','Service A','Service C','General WL Start']
      : ['Shared WL Stop','Service A','Shared WL Start','Shared WL Stop','Service C','Shared WL Start']);
  });

  it('keeps both UAT numbers and only the Upload predecessor in reopened files and wiki output', () => {
    const data = outputFixture();
    Object.assign(data.su[0], {alias:'',uat:'A/Upload;B/Deployment',uatNo:'12;3',rollbackNo:undefined,
      p:{uat:'12;3',rb:'9',at:'2026-12-31T00:00:00Z',result:'SUCCESS'}});
    const reopened = loadDocument(saveDocument({...loadDocument('{"schemaVersion":1}'), ...data}));
    expect(reopened.su[0]).toEqual(data.su[0]);
    expect(generateFarmWiki('Farm1','V',reopened)).toContain('| 20| 9| 12;3|');
  });

  it('treats missing Weblogic fields like blank fields in independent output', () => {
    const data = outputFixture();
    const env = data.envs[0];
    env.rows = [data.machine('Plain job', ''), data.machine('Named job', 'Machine-A')];
    env.wlS = '';
    const expected = generateFarmWiki('Farm1', 'W', data);
    Reflect.deleteProperty(env, 'wlS');
    Reflect.deleteProperty(env.rows[0], 'wl');
    for (const row of env.rows) Reflect.deleteProperty(row, 'vn');
    expect(generateFarmWiki('Farm1', 'W', data)).toBe(expected);
  });

  it('recovers a saved Farm script only when it matches C with the line breaks removed', () => {
    const data = outputFixture();
    data.rt[0].c = 'a.lst\r\nb.lst';
    data.su[0].scriptEnvs.Farm1 = 'a.lstb.lst';
    expect(generateFarmWiki('Farm1', 'V', data)).toContain('a.lst,b.lst');
    data.su[0].scriptEnvs.Farm1 = 'mine.lst';
    const wiki = generateFarmWiki('Farm1', 'W', data);
    expect(wiki).toContain('mine.lst');
    expect(wiki).not.toContain('a.lst,b.lst');
    data.su[0].scriptEnvs = {};
    expect(generateFarmWiki('Farm1', 'W', data)).not.toContain('Service A');
  });

  it.each(['V', 'W'] as const)('places all DB sections before jobs across tables in %s, then uses numeric sort and first occurrence', mode => {
    const data = outputFixture();
    const cn = data.envs[0];
    cn.rows = [
      { ...data.machine('Gateway', 'Shared'), group: '', sort: 10 },
      { ...data.machine('LGS Patch DB', ''), group: 'LottoCN' },
      { ...data.machine('First job', 'A'), group: 'Front' },
      { ...data.machine('Middle job', 'B'), group: 'Alpha' },
      { ...data.machine('Same group', 'A'), group: 'Front' }
    ];
    data.envs.push({ ...cn, name: 'VN Farm1', rows: [
      { ...data.machine('Last DB', ''), group: 'Alpha', sort: 10 },
      { ...data.machine('Second DB', ''), group: '', sort: 2 },
      { ...data.machine('Other job', 'C'), group: 'Other', sort: 2 }
    ] });
    const wiki = generateFarmWiki('Farm1', mode, data);
    const jobs = wiki.split('\n').filter(line => line.startsWith('| ')).map(line => line.split('|')[1].trim());
    expect(jobs).toEqual(['LGS Patch DB', 'Second DB', 'Last DB', 'First job', 'Same group', 'Middle job', 'Other job', 'Gateway']);
    expect(wiki.match(/ DB Start\n/g)).toHaveLength(3);
    expect(wiki.match(/ (?:Stop|Start)\|/g)).toHaveLength(8);
    expect(cn.rows[0].prod).toBe('Gateway');
  });

  it.each(['V', 'W'] as const)('keeps equal-priority groups in environment list order in %s', mode => {
    const data = outputFixture();
    const cn = data.envs[0];
    cn.rows = [
      { ...data.machine('Not selected', ''), group: '', incl: false },
      { ...data.machine('LGS Patch DB', ''), group: 'LottoCN.Farm1' },
      { ...data.machine('Web Deploy', ''), group: 'FrontCN.Farm1' },
      { ...data.machine('Numeric group', ''), group: '2' }
    ];
    data.envs.push({ ...cn, name: 'VN Farm1', rows: [
      { ...data.machine('Console Gateway BO Deploy', 'Gateway'), group: '' }
    ] });
    const wiki = generateFarmWiki('Farm1', mode, data);
    expect(wiki.split('\n').filter(line => line.startsWith('| ')).map(line => line.split('|')[1].trim()))
      .toEqual(['LGS Patch DB', 'Web Deploy', 'Numeric group', 'Console Gateway BO Deploy']);
    expect(generateAllWiki(['Farm1'], mode, data)).toBe(wiki);
    expect(cn.rows[0].prod).toBe('Not selected');
  });

  it.each(['V', 'W'] as const)('uses SIT_UAT column B only for stop/start rows in %s output', mode => {
    const data = outputFixture();
    data.rt.push({ ...data.rt[0], d: 'SIT second' });
    data.su.push({ ...data.su[0], sit: 'SIT second', wl: false });
    data.envs[0].rows = [
      data.machine('First deploy', 'Shared'),
      { ...data.machine('Second deploy', 'Other', 'Shared'), bind: 1 }
    ];
    const output = () => generateFarmWiki('Farm1', mode, data);
    const steps = (text: string) => text.split('\n').filter(line => / (Stop|Start)\|/.test(line));
    const text = output();
    expect(steps(text)).toEqual(['Stop', 'Start'].map(action =>
      `|${mode === 'V' ? 'General WL' : 'Shared WL'} ${action}|Y|X|X|X|Shared|X| | |`));
    expect(text).toContain('| Second deploy|');
    data.su[0].wl = false;
    const unchecked = output();
    expect(steps(unchecked)).toEqual([]);
    expect(unchecked).toContain('| First deploy|');
    expect(unchecked).toContain('| Second deploy|');
    data.su[0].wl = true;
    expect(output()).toBe(text);
  });

  it('keeps independent output blocks and environments adjacent without blank separator lines', () => {
    const data = outputFixture();
    data.envs[0].rows = [
      { ...data.machine('DB Patch', ''), group: 'A' },
      { ...data.machine('Service A', 'Machine-A'), group: 'A' },
      { ...data.machine('Plain Job', ''), group: 'B' },
      { ...data.machine('Service B', 'Machine-B'), group: 'C' }
    ];
    data.envs.push({ ...data.envs[0], name: 'CN Farm2' });
    const one = generateFarmWiki('Farm1', 'W', data);
    const all = generateAllWiki(['Farm1', 'Farm2'], 'W', data);
    expect(one).not.toMatch(/\n[\t ]*\n/);
    expect(all).not.toMatch(/\n[\t ]*\n/);
    expect(one).toContain('| DB Patch|');
    expect(one).toContain('| Plain Job|');
    expect(panelsOf(one).map(panel => panel.title)).toEqual(['Machine-A', 'Machine-B']);
    expect(all).toBe(one + '\n' + generateFarmWiki('Farm2', 'W', data));
    expect(generateAllWiki(['Farm1', 'Farm2'], 'V', data)).toBe(
      generateFarmWiki('Farm1', 'V', data) + '\n\n' + generateFarmWiki('Farm2', 'V', data));
  });

  it.each(['V', 'W'] as const)('omits unchecked machine rows and their Weblogic targets in %s output', mode => {
    const data = outputFixture();
    data.envs[0].rows[1] = { ...data.envs[0].rows[1], incl: true };
    data.envs[0].rows[2] = { ...data.envs[0].rows[2], incl: false };
    const text = generateAllWiki(['Farm1'], mode, data);
    expect(text).toContain('| Service A|'); // Legacy rows default to included.
    expect(text).toContain('| Service B|'); // Same SIT binding remains independently selectable.
    expect(text).not.toContain('Service C');
    expect(text).not.toContain('Machine-B');
    data.envs[0].rows.forEach(r => { r.incl = false; });
    expect(generateFarmWiki('Farm1', mode, data)).toBe('');
    expect(generateAllWiki(['Farm1'], mode, data)).toBe('');
  });

  it('merges matching B2B Weblogic names across CN and VN groups while keeping row versions', () => {
    const data = outputFixture();
    data.rt.push({ a: 'DEV VN', b: '31', c: 'N/A', d: 'SIT VN', e: '37' });
    data.su.push({ ...data.su[0], alias: 'VN', sit: 'SIT VN', uat: 'UAT VN', uatNo: '10', rollbackNo: '9' });
    data.envs = [
      { ...data.envs[0], name: 'CN B2B', vnS: 'B2B LGS VN Weblogic', rows: [
        { ...data.machine('B2B Lotto CN BO Deploy', '', 'B2B-LGS-GWBO01'), group: 'LottoCN.B2B' }
      ] },
      { ...data.envs[0], name: 'VN B2B', vnS: 'B2B LGS VN Weblogic', rows: [
        { ...data.machine('B2B Lotto VN BO Deploy', '', 'B2B-LGS-GWBO01'), group: 'LottoVN.B2B', bind: 1 },
        { ...data.machine('Other Target', '', 'B2B-LGS-CN01-A'), group: 'LottoVN.B2B', bind: 1 }
      ] }
    ];
    const independent = generateFarmWiki('B2B', 'W', data);
    const heading = '* Execute on Farm1(B2B) Jenkins（https://jenkins.example.test/）';
    expect(independent.split('\n')[0]).toBe(heading);
    const panels = panelsOf(independent);
    expect(panels.map(p => p.title)).toEqual(['B2B-LGS-GWBO01', 'B2B-LGS-CN01-A']);
    expect(panels[0].body).toContain('| B2B Lotto CN BO Deploy| Y| 20| 29| 30|');
    expect(panels[0].body).toContain('| B2B Lotto VN BO Deploy| Y| 37| 9| 10|');
    expect(panels[0].body.match(/B2B LGS VN Weblogic Stop/g)).toHaveLength(1);
    expect(panels[0].body.match(/B2B LGS VN Weblogic Start/g)).toHaveLength(1);
    expect(panels[0].body).not.toContain('| Other Target|');
    const general = generateFarmWiki('B2B', 'V', data);
    expect(general.split('\n')[0]).toBe(heading);
    expect(general).toContain('* Deployment LottoCN.B2B Start');
    expect(general).toContain('* Deployment LottoVN.B2B Start');
  });

  it('keeps same-named targets in different output environments separate', () => {
    const data = outputFixture();
    data.envs[0].rows = [data.machine('Farm1 Job', 'Shared-machine')];
    data.envs.push({ ...data.envs[0], name: 'CN Farm2', rows: [data.machine('Farm2 Job', 'Shared-machine')] });
    const panels = panelsOf(generateAllWiki(['Farm1', 'Farm2'], 'W', data));
    expect(panels).toHaveLength(2);
    expect(panels[0].body).toContain('| Farm1 Job|');
    expect(panels[0].body).not.toContain('| Farm2 Job|');
    expect(panels[1].body).toContain('| Farm2 Job|');
    expect(panels[1].body).not.toContain('| Farm1 Job|');
  });

  it('keeps plain and DB rows in their original groups when matching WL rows cross groups', () => {
    const data = outputFixture();
    data.envs[0].rows = [
      { ...data.machine('WL A', 'Machine-A'), group: 'A' },
      { ...data.machine('DB Patch', ''), group: 'B' },
      { ...data.machine('Plain', ''), group: 'B' },
      { ...data.machine('WL B', '', 'Machine-A'), group: 'B' }
    ];
    const text = generateFarmWiki('Farm1', 'W', data), panels = panelsOf(text);
    expect(panels).toHaveLength(1);
    expect(panels[0].body).toContain('| WL A|');
    expect(panels[0].body).toContain('| WL B|');
    expect(panels[0].body).not.toContain('| Plain|');
    expect(panels[0].body).not.toContain('| DB Patch|');
    expect(text).toContain('* Deployment B DB Start\n** ||B||');
    expect(text).toContain('* Deployment B Start\n** ||B||');
  });

  it.each(['V', 'W'] as const)('places the Execute line directly before deployment in %s output, including copy-all', mode => {
    const data = outputFixture();
    data.envs.push({ ...data.envs[0], name: 'CN Farm2' });
    const firstDeployment = mode === 'W' ? '** {panel:title=Deployment Machine-A Start}' : '* Deployment Service.Farm1 Start';
    const adjacency = '* Execute on Farm1 Jenkins（https://jenkins.example.test/）\n' + firstDeployment;
    expect(generateFarmWiki('Farm1', mode, data)).toContain(adjacency);
    const all = generateAllWiki(['Farm2', 'Farm1'], mode, data);
    expect(all).toContain(adjacency);
    expect(all).toContain('* Execute on Farm2 Jenkins（https://jenkins.example.test/）\n' + firstDeployment);
    expect(all.indexOf('Farm2 Jenkins')).toBeLessThan(all.indexOf('Farm1 Jenkins'));
  });

  it('groups independent panels by row machine names rather than the shared label', () => {
    const data = outputFixture();
    const panels = panelsOf(generateFarmWiki('Farm1', 'W', data));
    expect(panels.map(p => p.title)).toEqual(['Machine-A', 'Machine-B']);
    expect(panels[0].body).toContain('| Service A|');
    expect(panels[0].body).toContain('| Service B|');
    expect(panels[0].body).not.toContain('| Service C|');
    expect(panels[0].body).toContain('|Shared WL Stop|Y|X|X|X|Machine-A|');
    expect(panels[1].body).toContain('| Service C|');
    expect(panels[1].body).not.toContain('| Service A|');
    expect(panels[1].body).toContain('|Shared WL Start|Y|X|X|X|Machine-B|');
    const general = generateFarmWiki('Farm1', 'V', data);
    expect(general).toContain('|General WL Stop|Y|X|X|X|Machine-A,Machine-B|');
    expect(general).not.toContain('{panel:');
  });

  it('merges identical WL/VN values across tables, preserves labels and emits each row once per panel', () => {
    const data = outputFixture();
    data.envs[0].rows = [data.machine('Both columns', 'Machine-A', 'Machine-A'), data.machine('Two targets', 'Machine-A', 'Machine-B')];
    data.envs.push({ ...data.envs[0], name: 'VN Farm1', rows: [data.machine('VN Service', '', '  Machine-A  ')] });
    const panels = panelsOf(generateFarmWiki('Farm1', 'W', data));
    expect(panels.map(p => p.title)).toEqual(['Machine-A', 'Machine-B']);
    expect(panels[0].body.match(/\| Both columns\|/g)).toHaveLength(1);
    expect(panels[0].body).toContain('| VN Service|');
    expect(panels[0].body).toContain('|Shared WL Stop|Y|X|X|X|Machine-A|');
    expect(panels[0].body).toContain('|Shared VN Stop|Y|X|X|X|Machine-A|');
    expect(panels[0].body.indexOf('Shared VN Start')).toBeLessThan(panels[0].body.indexOf('Shared WL Start'));
    expect(panels[0].body).toContain('| Two targets|');
    expect(panels[1].body).toContain('| Two targets|');
    expect(panels[1].body).not.toContain('| Both columns|');
  });

  it('compares complete field values and leaves jobs with no WL/VN value outside panels', () => {
    const data = outputFixture();
    data.envs[0].rows = [data.machine('Set AB', 'A,B'), data.machine('Set AC', 'A,C'), data.machine('Plain', ' ', '')];
    const text = generateFarmWiki('Farm1', 'W', data), panels = panelsOf(text);
    expect(panels.map(p => p.title)).toEqual(['A,B', 'A,C']);
    expect(panels.every(p => !p.body.includes('| Plain|'))).toBe(true);
    expect(text).toContain('| Plain|');
  });

  it.each(['alias', 'sit', 'uat'] as const)('outputs X for a DB job identified by %s, even with an old rollback number', field => {
    const row: SitUatRow = { alias: 'Future Service', sit: 'SIT Future', uat: 'UAT Future', wl: false, incl: true,
      uatNo: '24', rollbackNo: '999', p: { uat: '24', rb: '23', at: '', result: 'ok' }, scriptEnvs: {} };
    row[field] += ' - db Patch';
    const rt: ReleaseRow[] = [{ a: 'DEV Future', b: '63', c: 'N/A', d: row.sit, e: '64' }];
    const envs: EnvTable[] = [{ name: 'DCS', url: '', wlL: '', vnL: '', wlS: '', vnS: '', rows: [
      { bind: 0, group: 'DCS', prod: 'Future', wl: '', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: false }
    ] }];
    expect(generateFarmWiki('DCS', 'V', { rt, su: [row], envs })).toContain('| Future| Y| 64| X| 24|');
  });

  it('outputs a manually fetched rollback number without claiming a push', () => {
    const rt: ReleaseRow[] = [{ a: 'DEV LGS', b: '74', c: 'N/A', d: 'SIT LGS', e: '76' }];
    const su = [{ alias: 'LGS', sit: 'SIT LGS', uat: 'UAT LGS', wl: false, incl: true,
      uatNo: '302', rollbackNo: '298', p: null, scriptEnvs: {} }];
    const envs: EnvTable[] = [{ name: 'CN Farm1', url: 'https://jenkins.example.test/', wlL: '', vnL: '', wlS: '', vnS: '', rows: [
      { bind: 0, group: 'LottoCN.Farm1', prod: 'LGS1', wl: '', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: false },
      { bind: 0, group: 'LottoCN.Farm1', prod: 'LGS2', wl: '', vn: '', remark: '', upload: '', sort: 2, manual: '', noRb: true }
    ] }];
    const text = generateFarmWiki('Farm1', 'V', { rt, su, envs });
    expect(text).toContain('| LGS1| Y| 76| 298| 302|');
    expect(text).toContain('| LGS2| Y| 76| X| 302|');
    // A legacy document can still have noRb=false alongside an Upload X.
    envs[0].rows[0].upload = 'X';
    for (const mode of ['V', 'W'] as const) {
      expect(generateFarmWiki('Farm1', mode, { rt, su, envs })).toContain('| LGS1| Y| 76| X| 302| | X|');
    }
    expect(su[0].p).toBeNull();
  });
  it('emits Execute on, panel header and a data row for a farm with content', () => {
    const rt: ReleaseRow[] = [
      { a: 'DEV-210 LGS', b: '74', c: 'N/A', d: 'TCG SIT - 10 LGS Deployment', e: '76' }
    ];
    const su: SitUatRow[] = [
      { alias: 'LGS', sit: 'TCG SIT - 10 LGS Deployment', uat: 'UAT LGS', wl: true, incl: true, uatNo: '80', p: { uat: '80', rb: '79', at: '', result: 'ok' }, scriptEnvs: {} }
    ];
    const envs: EnvTable[] = [
      {
        name: 'CN Farm1',
        url: 'https://jenkins-uat.example.local/',
        wlL: 'TCG LGS Weblogic',
        vnL: '',
        wlS: 'TCG LGS Weblogic',
        vnS: '',
        rows: [{ bind: 0, group: 'LottoCN.Farm1', prod: 'LGS1', wl: 'LGS1-A', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: false }]
      }
    ];
    const text = generateFarmWiki('Farm1', 'V', { rt, su, envs });
    expect(text).toContain('* Execute on Farm1 Jenkins（https://jenkins-uat.example.local/）');
    expect(text).toContain('||SubSystem||DEPLOYED||');
    expect(text).toContain('| LGS1| Y| 76| 79| 80|');
    expect(text).toContain('TCG LGS Weblogic Stop');
  });

  it('uses custom wiki templates for Execute on and header', () => {
    const rt: ReleaseRow[] = [
      { a: 'DEV-210 LGS', b: '74', c: 'N/A', d: 'TCG SIT - 10 LGS Deployment', e: '76' }
    ];
    const su: SitUatRow[] = [
      { alias: 'LGS', sit: 'TCG SIT - 10 LGS Deployment', uat: 'UAT LGS', wl: true, incl: true, uatNo: '80', p: { uat: '80', rb: '79', at: '', result: 'ok' }, scriptEnvs: {} }
    ];
    const envs: EnvTable[] = [
      {
        name: 'CN Farm1',
        url: 'https://jenkins-uat.example.local/',
        wlL: 'TCG LGS Weblogic',
        vnL: '',
        wlS: 'TCG LGS Weblogic',
        vnS: '',
        rows: [{ bind: 0, group: 'LottoCN.Farm1', prod: 'LGS1', wl: 'LGS1-A', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: false }]
      }
    ];
    const text = generateFarmWiki('Farm1', 'V', {
      rt, su, envs,
      wikiTpl: { executeOn: '* RUN {farm} @ {url}', header: '||X||' }
    });
    expect(text).toContain('* RUN Farm1 @ https://jenkins-uat.example.local/');
    expect(text).toContain('||X||');
  });
});
