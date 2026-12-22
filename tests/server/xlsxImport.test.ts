import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { cellValueToText, importXlsx } from '../../src/server/xlsxImport.js';

describe('cellValueToText', () => {
  it('unwraps nested hyperlink formula results', () => {
    expect(cellValueToText({
      formula: 'HYPERLINK("https://example.test","DEV-023 LGS Patch DB")',
      result: { text: 'DEV-023 LGS Patch DB', hyperlink: 'https://example.test' }
    })).toBe('DEV-023 LGS Patch DB');
    expect(cellValueToText({ text: 'TCG SIT - 01 LGS Patch DB', hyperlink: 'https://example.test/sit' }))
      .toBe('TCG SIT - 01 LGS Patch DB');
    expect(cellValueToText({
      text: { richText: [{ text: 'DEV-025 Draw Center V2 Patch DB' }] },
      hyperlink: 'https://jenkins.example.test/job/DEV-025%20Draw%20Center%20V2%20Patch%20DB'
    })).toBe('DEV-025 Draw Center V2 Patch DB');
  });
});

describe('importXlsx', () => {
  it('uses the exact Jenkins job from D links for both tables without changing UAT or the environment binding', async () => {
    const wb = new ExcelJS.Workbook();
    const qa = wb.addWorksheet('ReleaseTRM'), su = wb.addWorksheet('SIT_UAT');
    const env = wb.addWorksheet('CN Farm1');
    qa.addRow(['title']);
    su.addRow(['', 'weblogic', 'Alias', 'SIT', '', 'UAT']);
    const name = 'SIT - 35 Sample Deployment';
    const exact = 'SIT - 35  Sample Deployment';
    const href = 'https://ci.example.test/job/' + encodeURIComponent(exact) + '/';
    qa.addRow(['DEV', '11', 'N/A', {text:name, hyperlink:href}, '10']);
    su.addRow(['', '', 'Sample', name, '', 'UAT  Sample']);
    su.addRow(['', '', 'Other', name, '', 'UAT Other']);
    env.addRow([]); env.addRow([]);
    env.addRow(['', '', '', '', '', 'Other', name, '', 'UAT Other']);
    const result = await importXlsx(Buffer.from(await wb.xlsx.writeBuffer()));
    expect(result.rt[0].d).toBe(exact);
    expect(result.su.map(row => row.sit)).toEqual([exact, exact]);
    expect(result.su[0].uat).toBe('UAT  Sample');
    expect(result.envs[0].rows[0].bind).toBe(1);
    expect(JSON.stringify(result)).not.toContain('ci.example.test');
  });

  it('keeps conflicting jobs separate and ignores unrelated or malformed links', async () => {
    const wb = new ExcelJS.Workbook();
    const qa = wb.addWorksheet('ReleaseTRM'), su = wb.addWorksheet('SIT_UAT');
    qa.addRow(['title']);
    su.addRow(['', 'weblogic', 'Alias', 'SIT', '', 'UAT']);
    for (const [name, target] of [['SIT A','SIT%20A'], ['SIT A','SIT%20%20A'], ['SIT B','Other'], ['SIT C','SIT%ZZC']]) {
      qa.addRow(['DEV', '1', '', {text:name, hyperlink:'https://ci.example.test/job/'+target}, '2']);
    }
    su.addRow(['', '', 'Sample', 'SIT A', '', 'UAT A']);
    const result = await importXlsx(Buffer.from(await wb.xlsx.writeBuffer()));
    expect(result.rt.map(r=>r.d)).toEqual(['SIT A','SIT  A','SIT B','SIT C']);
    expect(result.su[0].sit).toBe('SIT A');
  });

  it('reads an xlsx and skips credential cells', async () => {
    const file = path.join(os.tmpdir(), 'ged-import-' + Date.now() + '.xlsx');
    const wb = new ExcelJS.Workbook();
    const su = wb.addWorksheet('SIT_UAT');
    su.addRow([]);
    su.addRow(['', 'weblogic', 'release note/ TRM', 'SIT', 'SIT No.', 'UAT', 'UAT No.', '', '', '', '', '', '', '', '', '', 'account', 'bot.user', 'password', 's3cret-token']);
    su.addRow(['', '', 'LGS-DB', 'TCG SIT - 01 LGS Patch DB', '', 'UAT - 01 TCG LGS Patch DB']);
    const env = wb.addWorksheet('CN Farm1');
    env.addRow([]);
    env.addRow(['', '', 'CN Farm1-', 'TCG LGS Weblogic', 'TCG LGS VN Weblogic']);
    env.getCell('F3').value = { formula: 'SIT_UAT!C3', result: 'LGS-DB' };
    env.getCell('L3').value = 'LGS Patch DB';
    env.getCell('O3').value = 'X';
    const copy = wb.addWorksheet('Copy Page');
    copy.getCell('T2').value = 'Farm1';
    copy.getCell('X2').value = 'https://ap.example.test/';
    await wb.xlsx.writeFile(file);
    try {
      const r = await importXlsx(file);
      expect(r.ok).toBe(true);
      expect(r.su[0].alias).toBe('LGS-DB');
      expect(r.envs[0].rows[0].bind).toBe(0);
      expect(JSON.stringify(r)).not.toMatch(/s3cret-token/);
      const fromBuf = await importXlsx(fs.readFileSync(file));
      expect(fromBuf.stats.su).toBe(r.stats.su);
    } finally {
      fs.unlinkSync(file);
    }
  });
});
