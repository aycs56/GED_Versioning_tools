import { describe, expect, it } from 'vitest';
import { collectGaps } from '../../src/domain/gaps.js';
import type { ReleaseRow, SitUatRow } from '../../src/domain/types.js';

const rt = (partial: Partial<ReleaseRow>): ReleaseRow => ({ a: '', b: '', c: '', d: '', e: '', ...partial });
const su = (partial: Partial<SitUatRow>): SitUatRow => ({
  alias: '', sit: '', uat: '', wl: false, incl: true, uatNo: '', p: null, scriptEnvs: {}, ...partial
});

describe('collectGaps', () => {
  it('allows a blank alias only for folder jobs and rejects malformed paths', () => {
    const g = collectGaps({
      rt:[rt({a:'DEV',d:'SIT Orders',e:'54'})],
      su:['A/Upload;B/Deploy','GME/Service Upload','Regular','A/B;'].map(uat => su({sit:'SIT Orders',uat})),
      credOk:true
    });
    expect(g.block.map(({i,kind})=>[i,kind])).toEqual([[2,'alias'],[3,'uatjob']]);
  });

  it('ignores untouched DB template rows when only Draw Center is being released', () => {
    const jobs = ['Draw Center V2 Patch DB', 'LGS Patch DB', 'LGS VN Patch DB', 'Draw Admin Patch DB', 'GRD Admin DB', 'CBS Patch MySQL DB'];
    const g = collectGaps({
      rt: jobs.map((job, i) => rt({
        a: 'DEV ' + job, d: 'SIT ' + job,
        ...(i === 0 ? { b: '112', c: 'TCG_DRAW_DCS_V2-v1.25.3.lst', e: '61 64' } : {})
      })),
      su: jobs.map(job => su({ alias: job, sit: 'SIT ' + job, uat: 'UAT ' + job })),
      credOk: true
    });
    expect(g.block).toEqual([]);
    expect(g.warn.map(({ i, kind }) => ({ i, kind }))).toEqual([{ i: 0, kind: 'uatno' }]);
    expect(g.total).toBe(1);
  });

  it.each(['', '   ', ' n/a '])('ignores an unfilled DB row with Script List %j', c => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', b: ' ', d: 'SIT DB Patch', e: '\t', c })],
      su: [su({ alias: 'DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB' })],
      credOk: true
    });
    expect(g).toEqual({ block: [], warn: [], total: 0 });
  });

  it('still blocks a DB row with only a DEV version and no script', () => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', b: '112', d: 'SIT DB Patch' })],
      su: [su({ alias: 'DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB' })],
      credOk: true
    });
    expect(g.block.map(x => x.kind)).toEqual(['dbscript']);
  });

  it.each(['', '112'])('still blocks a scripted DB row without SIT version (DEV %j)', b => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', b, c: 'patch.lst', d: 'SIT DB Patch' })],
      su: [su({ alias: 'DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB' })],
      credOk: true
    });
    expect(g.block.map(x => x.kind)).toEqual(['dbver']);
  });

  it('does not treat N/A as a script for an active DB row', () => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', c: 'N/A', d: 'SIT DB Patch', e: '64' })],
      su: [su({ alias: 'DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB' })],
      credOk: true
    });
    expect(g.block.map(x => x.kind)).toEqual(['dbscript']);
  });

  it('ignores DB gaps on explicitly excluded rows', () => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', c: 'patch.lst', d: 'SIT DB Patch' })],
      su: [su({ alias: 'DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB', incl: false })],
      credOk: true
    });
    expect(g).toEqual({ block: [], warn: [], total: 0 });
  });

  it('blocks DB rows with no script when they exist in ReleaseTRM', () => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV DB', d: 'SIT DB Patch', e: '3', c: '' })],
      su: [su({ alias: 'DCS V2 - DB Patch', sit: 'SIT DB Patch', uat: 'UAT DB' })],
      credOk: true
    });
    expect(g.block.some(x => x.kind === 'dbscript')).toBe(true);
  });

  it('blocks missing credentials', () => {
    const g = collectGaps({ rt: [], su: [], credOk: false });
    expect(g.block.some(x => x.kind === 'cred')).toBe(true);
  });

  it('warns when a versioned row has no UAT No', () => {
    const g = collectGaps({
      rt: [rt({ a: 'DEV LGS', d: 'SIT LGS', e: '76', c: 'N/A' })],
      su: [su({ alias: 'LGS', sit: 'SIT LGS', uat: 'UAT LGS' })],
      credOk: true
    });
    expect(g.warn.some(x => x.kind === 'uatno')).toBe(true);
    expect(g.block.some(x => x.kind === 'dbscript')).toBe(false);
  });
});
