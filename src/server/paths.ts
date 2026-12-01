import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const appDataDir = (): string => {
  const dir = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'GED_Versioning_tools');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const bakDir = (): string => {
  const dir = path.join(appDataDir(), 'bak');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const credPath = (): string => path.join(appDataDir(), 'jenkins.cred.json');

export const tplDir = (): string => {
  const dir = path.join(appDataDir(), 'templates');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
