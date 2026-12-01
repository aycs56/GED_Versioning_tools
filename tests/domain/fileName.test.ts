import { describe, expect, it } from 'vitest';
import { normalizeFileName } from '../../src/domain/fileName.js';

describe('normalizeFileName', () => {
  it('appends .gedrel and replaces illegal characters', () => {
    expect(normalizeFileName('TRM-42634')).toBe('TRM-42634.gedrel');
    expect(normalizeFileName('a:b/c?.gedrel')).toBe('a_b_c_.gedrel');
  });

  it('uses untitled when empty', () => {
    expect(normalizeFileName('   ')).toBe('untitled.gedrel');
  });
});
