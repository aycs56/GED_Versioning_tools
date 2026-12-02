import fs from 'node:fs';
import { appDataDir } from './paths.js';
import path from 'node:path';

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

export const saveSettings = (s: Partial<AppSettings>): AppSettings => {
  const next = { jenkinsBase: String(s.jenkinsBase ?? loadSettings().jenkinsBase ?? '').trim() };
  fs.writeFileSync(settingsPath(), JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
  return next;
};
