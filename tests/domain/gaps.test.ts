import { describe, expect, it } from 'vitest';
import { collectGaps } from '../../src/domain/gaps.js';
import type { ReleaseRow, SitUatRow } from '../../src/domain/types.js';

const rt = (partial: Partial<ReleaseRow>): ReleaseRow => ({ a: '', b: '', c: '', d: '', e: '', ...partial });
const su = (partial: Partial<SitUatRow>): SitUatRow => ({
  alias: '', sit: '', uat: '', wl: false, incl: true, uatNo: '', p: null, scriptEnvs: {}, ...partial
});

describe('collectGaps', () => {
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
