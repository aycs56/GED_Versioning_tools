import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Only stdin carries the secret. DPAPI binds the result to the current Windows user.
export function windowsSecret(input: string, operation: 'Protect' | 'Unprotect'): string {
  const command = [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.Security',
    '$bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd())',
    `$result=[Security.Cryptography.ProtectedData]::${operation}($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)`,
    '[Console]::Write([Convert]::ToBase64String($result))'
  ].join(';');
  const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  try {
    return execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', command], {
      input, encoding: 'utf8', windowsHide: true, timeout: 10000, stdio: ['pipe', 'pipe', 'pipe']
    }).trim();
  } catch {
    throw new Error('無法使用目前 Windows 帳戶的憑證，請到設定重新儲存。');
  }
}
