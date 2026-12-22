import { describe, expect, it } from 'vitest';
import { importGedSheet, type WorkbookCells } from '../../src/domain/sheetImport.js';

const C = (v: string, f?: string) => (f ? { v, f } : { v });
const row = (...cells: Array<string | { v: string; f?: string }>) =>
  cells.map(c => (typeof c === 'string' ? { v: c } : c));

const sample = (): WorkbookCells => ({
  SIT_UAT: [
    row('count', '', '', '', '', '', '', '', '', '', '', '', '', '', C('', '=CONCATENATE("{""url"":""",P2,""",""password"":""",T2,"""}")')),
    row('', 'weblogic', 'release note/ TRM', 'SIT', 'SIT No.', 'UAT', 'UAT No.', 'UAT Rollback #', '', '', 'open page', '', '', '', '', 'https://uat.example.test/job/', 'account', 'bot.user', 'password', 's3cret-token'),
    row('', '', 'LGS-DB', 'TCG SIT - 01 LGS Patch DB', '', 'UAT - 01 TCG LGS Patch DB'),
    row('', 'v', 'LGS', 'TCG SIT - 10 LGS Deployment', '', 'UAT - 10 TCG LGS Deployment'),
    row('', '', 'DOS', 'TCG SIT - 20 DOS', '', 'UAT - 20 DOS A'),
    row('', '', 'DOS', 'TCG SIT - 20 DOS', '', 'UAT - 20 DOS B')
  ],
  ReleaseTRM: [
    row('title'),
    row('DEV-023 LGS Patch DB', '', 'a.lst', 'TCG SIT - 01 LGS Patch DB', ''),
    row('DEV job', 'DEV BUILD #', 'Script List', 'SIT job', 'SIT BUILD #')
  ],
  'CN Farm1': [
    row(''),
    row('', '', 'CN Farm1-', 'TCG LGS Weblogic', 'TCG LGS VN Weblogic'),
    row('', '', '', '', '', C('LGS-DB', '=SIT_UAT!C3'), C('TCG SIT - 01 LGS Patch DB', '=SIT_UAT!D3'), '', C('UAT - 01 TCG LGS Patch DB', '=SIT_UAT!F3'), '', '', 'LGS Patch DB', '', 'https://db.example.test/', 'X'),
    row('', 'v', 'LottoCN.Farm1', 'TCG-LGS01-A', '', C('LGS', '=SIT_UAT!C4'), C('TCG SIT - 10 LGS Deployment', '=SIT_UAT!D4'), '', C('UAT - 10 TCG LGS Deployment', '=SIT_UAT!F4'), '', '', 'TCG LGS01-A Deploy', '', 'Upload job')
  ],
  'Copy Page': [
    row('Group', 'sort', 'job count', 'Target Range', 'Reigon', 'Label', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Farm label', '', '', '', 'url'),
    row('CN Farm1-x', '', '', '', 'Farm1', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Farm1', '', '', '', 'https://ap.example.test/')
  ]
});

describe('importGedSheet', () => {
  it('joins multiline release scripts without changing job names or adjacent rows', () => {
    const wb = sample();
    wb.ReleaseTRM[1][2] = C('a.lst\r\nb.lst\rc.lst\n\n d.lst');
    const result = importGedSheet(wb);
    expect(result.rt[0]).toMatchObject({c:'a.lst,b.lst,c.lst,d.lst',d:'TCG SIT - 01 LGS Patch DB'});
    expect(result.rt[1].c).toBe('Script List');
  });

  it('imports SIT_UAT and env rows, binds by formula, and never copies credentials', () => {
    const r = importGedSheet(sample());
    expect(r.ok).toBe(true);
    expect(r.su).toHaveLength(4);
    expect(r.su[0]).toMatchObject({ alias: 'LGS-DB', sit: 'TCG SIT - 01 LGS Patch DB', uat: 'UAT - 01 TCG LGS Patch DB', wl: false });
    expect(r.su[1].wl).toBe(true);
    expect(r.envs).toHaveLength(1);
    expect(r.envs[0].url).toBe('https://ap.example.test/');
    expect(r.envs[0].wlL).toBe('TCG LGS Weblogic');
    expect(r.envs[0].rows[0].bind).toBe(0);
    expect(r.envs[0].rows[0].noRb).toBe(true);
    expect(r.envs[0].rows[1].bind).toBe(1);
    expect(r.envs[0].rows.every(row => row.incl === true)).toBe(true);
    const blob = JSON.stringify(r);
    expect(blob).not.toMatch(/s3cret-token/);
    expect(blob).not.toMatch(/bot\.user/);
    expect(r.skippedSecrets).toBeGreaterThan(0);
    expect(r.issues.some(i => i.kind === 'alias-dup' && /DOS/.test(i.detail))).toBe(true);
  });

  it('disables rollback for Upload X and also honors the separate rollback marker', () => {
    const wb = sample();
    const env = wb['CN Farm1'];
    const deployment = env[3];
    deployment[14] = C('X');
    const cannotRollback = deployment.slice();
    cannotRollback[10] = C('X');
    cannotRollback[14] = C('');
    env.push(cannotRollback);
    const rows = importGedSheet(wb).envs[0].rows;
    expect(rows[1]).toMatchObject({ upload: 'X', noRb: true });
    expect(rows[2]).toMatchObject({ upload: '', noRb: true });
    expect(rows[0]).toMatchObject({ upload: 'X', noRb: true }); // DB job
  });

  it('stops when SIT_UAT sheet is missing', () => {
    const r = importGedSheet({ ReleaseTRM: [row('DEV-1', '', '', 'SIT-1', '')] });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/SIT_UAT/);
  });

  it('uses Copy Page T/X pairs and the actual PCSO headers, including jobs without a PROD cell', () => {
    const wb = sample();
    wb.SIT_UAT.splice(2, 0, []); // F4 below refers to the first job despite this blank worksheet row.
    const copy = wb['Copy Page'];
    const farm = (name: string, url: string) => {
      const cells = row(...Array(24).fill(''));
      cells[4] = C('unrelated group'); cells[19] = C(name); cells[23] = C(url);
      return cells;
    };
    copy.push(farm('Lotto PCSO', 'PCSO url'), farm('FarmS1', 's1 jenkins ap url'));
    const title = row('', '', '', 'PCSO WL', 'PCSO VN', '', '', '', '', '', 'PROD', 'Comment', 'Remark', 'Upload Build');
    title[23] = C('sort');
    const job = row('', '', '', '', '', C('LGS-DB', '=SIT_UAT!C4'), '', '', '', '', 'PROD machine', 'manual target', 'remark', 'upload');
    job[23] = C('12');
    wb['Lotto PCSO'] = [[],title,job,row('', '', '', '', '', C('LGS-DB', '=SIT_UAT!C4'))];
    wb['VN FarmS1'] = [[],title,job];
    const { envs } = importGedSheet(wb);
    expect(envs.map(e => e.url)).toEqual(['https://ap.example.test/', 'PCSO url', 's1 jenkins ap url']);
    expect(envs[1]).toMatchObject({wlL:'PCSO WL', vnL:'PCSO VN', wlS:'PCSO WL', vnS:'PCSO VN'});
    expect(envs[1].rows).toHaveLength(2);
    expect(envs[1].rows[0]).toMatchObject({prod:'PROD machine', manual:'manual target', remark:'remark', upload:'upload', sort:12, bind:0});
  });
});
