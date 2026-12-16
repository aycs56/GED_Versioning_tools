import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { appDataDir } from './paths.js';
import type { EnvTable, ReleaseTrmJenkins } from '../domain/types.js';

type EnvironmentSettings = Pick<EnvTable, 'url' | 'wlL' | 'vnL' | 'wlS' | 'vnS'>;
export type AppSettings = {
  jenkinsBase: string;
  releaseTrmJenkins?: ReleaseTrmJenkins;
  sitAccount?: { user: string; encrypted: string };
  environmentSettings?: Record<string, EnvironmentSettings>;
};

export const settingsPath = (): string => path.join(appDataDir(), 'settings.json');

export const loadSettings = (): AppSettings => {
  try {
    const o = JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) as Partial<AppSettings>;
    return { jenkinsBase: String(o.jenkinsBase || '').trim(), releaseTrmJenkins: o.releaseTrmJenkins, sitAccount: o.sitAccount, environmentSettings: o.environmentSettings };
  } catch {
    return { jenkinsBase: '' };
  }
};

export const saveSettings = (changes: Partial<AppSettings>): void => {
  const settings = { ...loadSettings(), ...changes };
  const file = settingsPath();
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(settings, null, 2), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
};
