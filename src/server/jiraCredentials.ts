import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { windowsSecret as dpapi } from './windowsSecret.js';
import { appDataDir } from './paths.js';

const tokenFile = () => path.join(appDataDir(), 'jira.cred.json');

export const hasJiraToken = () => fs.existsSync(tokenFile());

export function saveJiraToken(token: string): void {
  if (!token || /\s/.test(token)) throw new Error('請填寫有效的 Jira 個人存取 Token。');
  const encrypted = dpapi(Buffer.from(token, 'utf8').toString('base64'), 'Protect');
  const file = tokenFile(), tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify({ encrypted }), { flag: 'wx', mode: 0o600 });
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

export const clearJiraToken = () => fs.rmSync(tokenFile(), { force: true });

export function readJiraToken(): string {
  try {
    const { encrypted } = JSON.parse(fs.readFileSync(tokenFile(), 'utf8'));
    return Buffer.from(dpapi(encrypted, 'Unprotect'), 'base64').toString('utf8');
  } catch {
    throw new Error('無法讀取已保存的 Jira Token，請到設定重新儲存。');
  }
}
