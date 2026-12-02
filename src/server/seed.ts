import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appDataDir } from './paths.js';

export type OfficialHosts = {
  jenkinsBase: string;
  envAp: Record<string, string>;
  rewrite: { from: string; to: string }[];
};

const appSeedPath = (): string => path.join(appDataDir(), 'seed', 'jenkins-hosts.json');

const repoSeedPath = (): string =>
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '參考文件', 'seed', 'jenkins-hosts.json');

const readHosts = (file: string): OfficialHosts | null => {
  try {
    const o = JSON.parse(fs.readFileSync(file, 'utf8')) as OfficialHosts;
    if (!o || typeof o !== 'object') return null;
    const jenkinsBase = String(o.jenkinsBase || '').trim();
    const envAp = o.envAp && typeof o.envAp === 'object' && !Array.isArray(o.envAp)
      ? Object.fromEntries(Object.entries(o.envAp).map(([k, v]) => [k, String(v || '').trim()]))
      : {};
    const rewrite = Array.isArray(o.rewrite)
      ? o.rewrite
        .filter(x => x && x.from && x.to)
        .map(x => ({ from: String(x.from), to: String(x.to) }))
      : [];
    if (!jenkinsBase && !rewrite.length && !Object.keys(envAp).length) return null;
    return { jenkinsBase, envAp, rewrite };
  } catch {
    return null;
  }
};

const copySeed = (from: OfficialHosts, dest: string): void => {
  try {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, JSON.stringify(from, null, 2), { encoding: 'utf8', mode: 0o600 });
    }
  } catch {
    /* APPDATA 不可寫時略過 */
  }
};

export const loadOfficialHosts = (): OfficialHosts | null => {
  const fromApp = readHosts(appSeedPath());
  if (fromApp?.jenkinsBase) return fromApp;
  const fromRepo = readHosts(repoSeedPath());
  if (fromRepo) {
    copySeed(fromRepo, appSeedPath());
    return fromRepo;
  }
  return fromApp;
};
