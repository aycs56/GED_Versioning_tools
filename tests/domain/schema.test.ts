import { describe, expect, it } from 'vitest';
import { loadDocument, saveDocument, SCHEMA_VERSION } from '../../src/domain/schema.js';

describe('gedrel schema', () => {
  it('reopens the same Jira ticket, pending relations and per-ticket order; legacy files start without a composer', () => {
    const doc = loadDocument('{"schemaVersion":1}');
    expect(doc.trmComposer).toBeUndefined();
    doc.trmComposer = { mode:'W', sources:[null, 'TRM-7'], tickets:[
      { id:'1d237c17-7806-4d53-82ff-63b03b54319f', type:'PRD', key:'TRM-28', title:'Custom',
        time:'2026-12-15T22:00', farms:['Farm2','Farm1'], pendingLinks:['TRM-7'] }
    ] };
    expect(loadDocument(saveDocument(doc)).trmComposer).toEqual(doc.trmComposer);
    doc.trmComposer.titleSuffix='第二批 & 修正';
    expect(loadDocument(saveDocument(doc)).trmComposer).toEqual(doc.trmComposer);
    doc.trmComposer.tickets[0].key='malformed';
    expect(()=>saveDocument(doc)).toThrow('工單資料');
  });
  it('round-trips per-machine release selection and accepts legacy rows without it', () => {
    const row = { bind: 0, group: 'Service', prod: 'Service', wl: '', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: false };
    const doc = loadDocument(JSON.stringify({ schemaVersion: 1, envs: [{ name: 'CN Farm1', rows: [row, { ...row, incl: false }, { ...row, incl: true }] }] }));
    const reopened = loadDocument(saveDocument(doc));
    expect(reopened.envs[0].rows.map(r => r.incl !== false)).toEqual([true, false, true]);
  });

  it('preserves a manual rollback number while keeping legacy files readable', () => {
    const base = { alias: 'Alpha', sit: 'SIT Alpha', uat: 'UAT Alpha', wl: false, incl: true, uatNo: '302', p: null, scriptEnvs: {} };
    const doc = loadDocument(JSON.stringify({ schemaVersion: 1, su: [{ ...base, rollbackNo: '298' }, base] }));
    const reopened = loadDocument(saveDocument(doc));
    expect(reopened.su[0].rollbackNo).toBe('298');
    expect(reopened.su[0].p).toBeNull();
    expect(reopened.su[1].rollbackNo).toBeUndefined();
  });

  it('round-trips a document without credentials', () => {
    const doc = {
      schemaVersion: SCHEMA_VERSION,
      fileName: 'TRM-42634.gedrel',
      jiraSrc: 'TRM-42634',
      tcgTickets: 'TCG-123\nTCG-456',
      trmTickets: 'TRM-789',
      releaseTrmJenkins: { dev: 'https://dev.example.test/', sit: '' },
      rt: [{ a: 'DEV-210', b: '74', c: 'N/A', d: 'SIT LGS', e: '76' }],
      su: [{ alias: 'LGS', sit: 'SIT LGS', uat: 'UAT LGS', wl: true, incl: true, uatNo: '', p: null, scriptEnvs: {} }],
      envs: [{ name: 'CN Farm1', url: 'https://jenkins-uat.example.local/', wlL: 'TCG LGS Weblogic', vnL: '', wlS: '', vnS: '', rows: [] }],
      outSel: { Farm1: { on: true, sort: 20 } },
      colWidths: {},
      tplApprove: 'Hi {TRM單號}',
      tplDev: 'check {環境順序}',
      tplMarkSu: 'HI GED\n\n{TRM單號}\n\n{TCG單號}\n\n{環境順序}',
      wikiTpl: {
        executeOn: '* Execute on {farm} Jenkins（{url}）',
        deploy: '* Deployment {group} Start',
        deployDb: '* Deployment {group} DB Start',
        group: '** ||{group}||',
        panel: '** {panel:title=Deployment {title} Start}',
        header: '||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||',
        row: '| {prod}| Y| {sit}| {rb}| {uat}| {comment}| {upload}| | {remark}|',
        wl: '|{label} {kind}|Y|X|X|X|{names}|X| | |'
      },
      charLimit: 32767,
      bakKeep: 3
    };
    const json = saveDocument(doc);
    expect(json).not.toMatch(/token|password|secret/i);
    const back = loadDocument(json);
    expect(back.jiraSrc).toBe('TRM-42634');
    expect(back.tcgTickets).toBe('TCG-123\nTCG-456');
    expect(back.trmTickets).toBe('TRM-789');
    expect(back.tplMarkSu).toBe(doc.tplMarkSu);
    expect(loadDocument(saveDocument({ ...doc, tplMarkSu: '' })).tplMarkSu).toBe('');
    expect(loadDocument(saveDocument({ ...doc, tplMarkSu: undefined })).tplMarkSu).toBeUndefined();
    expect(loadDocument(saveDocument({ ...doc, trmTickets: '' })).trmTickets).toBe('');
    expect(back.releaseTrmJenkins).toEqual(doc.releaseTrmJenkins);
    expect(back.envs).toEqual(doc.envs);
    expect(back.rt[0].d).toBe('SIT LGS');
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('rejects a newer schema', () => {
    expect(() => loadDocument(JSON.stringify({ schemaVersion: 99 }))).toThrow(/較新/);
  });

  it('rejects damaged JSON', () => {
    expect(() => loadDocument('{')).toThrow(/損毀/);
  });
});
