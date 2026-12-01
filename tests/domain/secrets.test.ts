import { describe, expect, it } from 'vitest';
import { looksLikeSecret } from '../../src/domain/secrets.js';

describe('looksLikeSecret', () => {
  it('flags password and token cells so import can skip them', () => {
    expect(looksLikeSecret('password', 'hunter2')).toBe(true);
    expect(looksLikeSecret('API Token', 'abcd')).toBe(true);
    expect(looksLikeSecret('SIT job', 'TCG SIT - 10 LGS Deployment')).toBe(false);
  });
});
