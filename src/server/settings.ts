import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { appDataDir } from './paths.js';

export type AppSettings = { jenkinsBase: string };

export const settingsPath = (): string => path.join(appDataDir(), 'settings.json');

export const loadSettings = (): AppSettings => {
  try {
    const o = JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) as { jenkinsBase?: string };
    return { jenkinsBase: String(o.jenkinsBase || '').trim() };
  } catch {
    return { jenkinsBase: '' };
  }
};

export const saveSettings = (settings: AppSettings): void => {
  const file = settingsPath();
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(settings, null, 2), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
};
