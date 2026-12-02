import { describe, expect, it } from 'vitest';
import { generateFarmWiki } from '../../src/domain/output.js';
import type { EnvTable, ReleaseRow, SitUatRow } from '../../src/domain/types.js';

describe('generateFarmWiki', () => {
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
