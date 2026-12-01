import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const scriptText = (save: boolean): string => `
Add-Type -AssemblyName System.Windows.Forms
$d = New-Object System.Windows.Forms.${save ? 'SaveFileDialog' : 'OpenFileDialog'}
$d.Filter = $env:GED_PICK_FILTER
$d.FileName = $env:GED_PICK_NAME
$d.OverwritePrompt = $false
$d.AddExtension = $true
$d.DefaultExt = 'gedrel'
[void][System.Windows.Forms.Application]::EnableVisualStyles()
if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
  [Console]::Out.Write($d.FileName)
}
`.trim();

export const pickFile = (save: boolean, suggested: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const script = path.join(os.tmpdir(), `ged-pick-${process.pid}-${Date.now()}.ps1`);
    fs.writeFileSync(script, '\uFEFF' + scriptText(save), 'utf8');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', script],
      {
        windowsHide: true,
        env: {
          ...process.env,
          GED_PICK_FILTER: save
            ? 'GED 上版檔 (*.gedrel)|*.gedrel|所有檔案 (*.*)|*.*'
            : 'GED 上版檔 (*.gedrel)|*.gedrel|所有檔案 (*.*)|*.*',
          GED_PICK_NAME: suggested || ''
        }
      },
      (err, stdout) => {
        try { fs.unlinkSync(script); } catch { /* ignore */ }
        if (err) return reject(err);
        const p = String(stdout || '').trim();
        if (!p) return reject(new Error('cancelled'));
        resolve(p);
      }
    );
  });
