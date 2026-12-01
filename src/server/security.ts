import { randomBytes } from 'node:crypto';

export const newCsrf = (): string => randomBytes(24).toString('hex');

export const isLoopback = (addr: string | undefined): boolean =>
  addr === '127.0.0.1' || addr === '::1' || addr === ':ffff:127.0.0.1';
