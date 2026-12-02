import { describe, expect, it } from 'vitest';
import { generateAllWiki, generateFarmWiki } from '../../src/domain/output.js';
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
