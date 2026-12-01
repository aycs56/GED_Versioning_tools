import fs from 'node:fs';
import { credPath } from './paths.js';

export type JenkinsCred = { user: string; token: string };

export const credStatus = (): { set: boolean; user: string } => {
  try {
    const raw = fs.readFileSync(credPath(), 'utf8');
    const o = JSON.parse(raw) as JenkinsCred;
    return { set: !!(o.user && o.token), user: o.user || '' };
  } catch {
    return { set: false, user: '' };
  }
};

export const saveCred = (user: string, token: string): void => {
  const p = credPath();
  fs.writeFileSync(p, JSON.stringify({ user, token }), { encoding: 'utf8', mode: 0o600 });
};

export const clearCred = (): void => {
  try { fs.unlinkSync(credPath()); } catch { /* already gone */ }
};

export const readCred = (): JenkinsCred | null => {
  const s = credStatus();
  if (!s.set) return null;
  const o = JSON.parse(fs.readFileSync(credPath(), 'utf8')) as JenkinsCred;
  return o;
};
