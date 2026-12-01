import { describe, expect, it } from 'vitest';
import { isLoopback } from '../../src/server/security.js';

describe('isLoopback', () => {
  it('allows only local addresses', () => {
    expect(isLoopback('127.0.0.1')).toBe(true);
    expect(isLoopback('::1')).toBe(true);
    expect(isLoopback('10.0.0.5')).toBe(false);
  });
});
