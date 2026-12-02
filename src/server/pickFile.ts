import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const dialogScript = (save: boolean): string => `
Add-Type -AssemblyName System.Windows.Forms
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[void][System.Windows.Forms.Application]::EnableVisualStyles()
$d = New-Object System.Windows.Forms.${save ? 'SaveFileDialog' : 'OpenFileDialog'}
$d.Filter = $env:GED_PICK_FILTER
$d.FileName = $env:GED_PICK_NAME
$d.OverwritePrompt = $false
$d.AddExtension = $true
$d.DefaultExt = $env:GED_PICK_EXT
$d.ShowHelp = $true
$d.AutoUpgradeEnabled = $false
$d.CheckFileExists = ${save ? '$false' : '$true'}
$d.CheckPathExists = $true
$form = New-Object System.Windows.Forms.Form
$form.TopMost = $true
$form.ShowInTaskbar = $false
$form.FormBorderStyle = 'FixedToolWindow'
$form.StartPosition = 'Manual'
$form.Size = New-Object System.Drawing.Size(1, 1)
$form.Location = New-Object System.Drawing.Point(-2000, -2000)
$form.Opacity = 0
[void]$form.Show()
$form.Activate()
$form.TopMost = $true
try {
  $r = $d.ShowDialog($form)
  if ($r -eq [System.Windows.Forms.DialogResult]::OK -and $d.FileName) {
    [Console]::Out.Write($d.FileName)
  }
} finally {
  $form.Close()
  $form.Dispose()
}
`.trim();

export const pickFile = (save: boolean, suggested: string, kind: 'gedrel' | 'xlsx' = 'gedrel'): Promise<string> =>
  new Promise((resolve, reject) => {
    const script = path.join(os.tmpdir(), `ged-pick-${process.pid}-${Date.now()}.ps1`);
    fs.writeFileSync(script, '\uFEFF' + dialogScript(save), 'utf8');
    const xlsx = kind === 'xlsx';
    console.log('選檔視窗：' + (save ? '儲存' : '開啟') + (xlsx ? ' xlsx' : ' gedrel'));
    execFile(
      'powershell.exe',
      ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Normal', '-File', script],
      {
        windowsHide: false,
        encoding: 'utf8',
        env: {
          ...process.env,
          GED_PICK_FILTER: xlsx
            ? 'Excel / Google 匯出 (*.xlsx)|*.xlsx|所有檔案 (*.*)|*.*'
            : save
              ? 'GED 上版檔 (*.gedrel)|*.gedrel|所有檔案 (*.*)|*.*'
              : 'GED 上版檔 (*.gedrel)|*.gedrel|所有檔案 (*.*)|*.*',
          GED_PICK_NAME: suggested || '',
          GED_PICK_EXT: xlsx ? 'xlsx' : 'gedrel'
        }
      },
      (err, stdout, stderr) => {
        try { fs.unlinkSync(script); } catch { /* ignore */ }
        if (err) {
          console.error('選檔失敗', err.message, stderr);
          return reject(err);
        }
        const p = String(stdout || '').trim();
        if (!p) return reject(new Error('cancelled'));
        resolve(p);
      }
    );
  });
