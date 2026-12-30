import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLibrary } from '../src/server/templates.js';
import { listHistory, openHistory } from '../src/server/versionHistory.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'templates', 'library.json');
const library = readLibrary();
if (library.revision === '') throw new Error('找不到本機模板庫，請先確認 APPDATA，避免覆蓋既有快照。');

const tpls = library.tpls.map(({ folder, ...template }) => ({
  ...template,
  folder: path.basename(folder || '')
}));
const snapshot = JSON.stringify({ lastTplId: library.lastTplId, tpls }, null, 2) + '\n';

function checkContent(name: string, content: string) {
  if (/(?:password|passwd|pwd|secret|token|credential|api[_-]?key)["']?\s*[:=]\s*["']?[^"\s,}]+|github_pat_|gh[pousr]_[a-z0-9]{30,}|-----BEGIN .*PRIVATE KEY|https?:\/\/[^/\s]+:[^/\s]+@/i.test(content)) {
    throw new Error(name + ' 可能含有憑證，請檢查後再提交。');
  }
}

checkContent('模板庫', snapshot);
const { files } = listHistory(root);
for (const { name } of files) {
  const saved = openHistory(root, name);
  checkContent(name, fs.readFileSync(saved.path, 'utf8'));
}

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, snapshot, 'utf8');
console.log(`已匯出 ${tpls.length} 份模板，已檢查 ${files.length} 份工作檔。請核對 Git 差異後一併提交。`);
