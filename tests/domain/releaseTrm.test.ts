import { describe, expect, it } from 'vitest';
import {
  hasScript,
  isHeaderRow,
  isSectionRow,
  lastBuildNumber,
  normalizeBuildCell
} from '../../src/domain/releaseTrm.js';

describe('lastBuildNumber', () => {
  it('takes the last whitespace-separated number', () => {
    expect(lastBuildNumber('74 76')).toBe('76');
    expect(lastBuildNumber('366 368 369')).toBe('369');
  });

  it('strips a leading hash', () => {
    expect(lastBuildNumber('#192')).toBe('192');
  });

  it('turns pasted 302.0 into 302', () => {
    expect(lastBuildNumber('302.0')).toBe('302');
    expect(normalizeBuildCell('302.0')).toBe('302');
    expect(lastBuildNumber('74 302.0')).toBe('302');
  });

  it('treats full-width spaces as separators', () => {
    expect(lastBuildNumber('74　76')).toBe('76');
  });

  it('returns empty when there is no number', () => {
    expect(lastBuildNumber('')).toBe('');
    expect(lastBuildNumber('N/A')).toBe('');
  });
});

describe('row kinds', () => {
  it('detects header and section rows', () => {
    expect(isHeaderRow({ a: 'DEV job', b: '', c: '', d: 'SIT job', e: '' })).toBe(true);
    expect(isSectionRow({ a: 'B/F_DCS', b: '', c: '', d: '', e: '' })).toBe(true);
    expect(isSectionRow({ a: 'DEV-200 DCS Deployment', b: '5', c: 'N/A', d: 'SIT x', e: '5' })).toBe(false);
  });
});

describe('hasScript', () => {
  it('treats N/A as no script and blank as not provided', () => {
    expect(hasScript('N/A')).toBe(false);
    expect(hasScript(' n/a ')).toBe(false);
    expect(hasScript('')).toBe(false);
    expect(hasScript('20261109.lst')).toBe(true);
    expect(hasScript('a.lst,b.lst')).toBe(true);
  });
});
