import { describe, expect, it } from 'vitest';
import { farmOf, validEnvName } from '../../src/domain/envName.js';

describe('validEnvName', () => {
  it('accepts CN/VN/OTHER farms and special tables', () => {
    expect(validEnvName('CN Farm8')).toBe(true);
    expect(validEnvName('VN B2B')).toBe(true);
    expect(validEnvName('OTHER FarmH1')).toBe(true);
    expect(validEnvName('DCS')).toBe(true);
    expect(validEnvName('DCS PCSO')).toBe(true);
    expect(validEnvName('Lotto PCSO')).toBe(true);
  });

  it('rejects names without a region prefix', () => {
    expect(validEnvName('ABC Farm1')).toBe(false);
    expect(validEnvName('Farm1')).toBe(false);
  });
});

describe('farmOf', () => {
  it('strips the region prefix for output grouping', () => {
    expect(farmOf('CN Farm1')).toBe('Farm1');
    expect(farmOf('DCS')).toBe('DCS');
  });
});
