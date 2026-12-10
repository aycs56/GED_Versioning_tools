import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appDataDir } from './paths.js';

const tokenFile = () => path.join(appDataDir(), 'jira.cred.json');

// DPAPI binds the saved credential to this Windows user. Only stdin carries secret data.
function dpapi(input: string, operation: 'Protect' | 'Unprotect'): string {
  const command = [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.Security',
    '$bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd())',
    `$result=[Security.Cryptography.ProtectedData]::${operation}($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)`,
    '[Console]::Write([Convert]::ToBase64String($result))'
  ].join(';');
  try {
    const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    return execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', command], {
      input, encoding: 'utf8', windowsHide: true, timeout: 10000, stdio: ['pipe', 'pipe', 'pipe']
    }).trim();
  } catch {
    throw new Error('無法使用目前 Windows 帳戶的 Jira Token，請到設定重新儲存。');
  }
}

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
