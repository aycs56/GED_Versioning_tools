import { describe, expect, it } from 'vitest';
import { generateFarmWiki } from '../../src/domain/output.js';
import type { EnvTable, ReleaseRow, SitUatRow } from '../../src/domain/types.js';

describe('generateFarmWiki', () => {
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
