import fs from 'node:fs';
import path from 'node:path';
import type { GedDocument } from '../domain/types.js';
import { readGedrel, writeGedrel } from './files.js';

export class HistoryError extends Error {
  constructor(message: string, public status = 400, public code = 'INVALID_FILE', public fileName?: string) {
    super(message);
  }
}

function historyDirectory(root: string): string {
  const dir = path.join(path.resolve(root), 'version history');
  let stat = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (!stat) {
    fs.mkdirSync(dir, { recursive: true });
    stat = fs.lstatSync(dir);
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new HistoryError('version history 必須是專案內的一般資料夾，不能使用連結');
  return dir;
}

function historyFileName(name: string): string {
  if (typeof name !== 'string') throw new HistoryError('請輸入檔案名稱');
  const stem = name.trim().replace(/(?:\.gedrel)+$/i, '');
  if (!stem) throw new HistoryError('請輸入檔案名稱');
  if (stem.length > 180 || /[<>:"/\\|?*\u0000-\u001f]/.test(stem) || /[. ]$/.test(stem)
    || /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(stem)) {
    throw new HistoryError('請使用有效的檔案名稱，不可包含路徑或 Windows 保留名稱');
  }
  return stem + '.gedrel';
}

function resolveHistoryFile(root: string, name: string) {
  const normalized = historyFileName(name);
  const directory = historyDirectory(root);
  const actual = fs.readdirSync(directory).find(f => f.toLowerCase() === normalized.toLowerCase()) || normalized;
  const filePath = path.join(directory, actual);
  const stat = fs.lstatSync(filePath, { throwIfNoEntry: false });
  if (stat && (stat.isSymbolicLink() || !stat.isFile() || stat.nlink > 1)) throw new HistoryError('只能讀寫 version history 內的一般 .gedrel 檔案');
  return { filePath, fileName: actual, exists: !!stat };
}

export function listHistory(root: string): { directory: string; files: { name: string; modifiedAt: string }[] } {
  const directory = historyDirectory(root);
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter(f => f.isFile() && !f.isSymbolicLink() && /\.gedrel$/i.test(f.name))
    .flatMap(f => {
      const stat = fs.lstatSync(path.join(directory, f.name), { throwIfNoEntry: false });
      return stat?.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 ? [{ name: f.name, modifiedAt: stat.mtime.toISOString() }] : [];
    })
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt) || a.name.localeCompare(b.name));
  return { directory, files };
}

export function savedHistoryPath(root: string, name: string): string {
  const target = resolveHistoryFile(root, name);
  if (!target.exists) throw new HistoryError('檔案不存在，請重新整理清單後再選擇', 404, 'FILE_NOT_FOUND');
  return target.filePath;
}

export function openHistory(root: string, name: string): { path: string; doc: GedDocument } {
  const file = savedHistoryPath(root, name);
  return { path: file, doc: readGedrel(file) };
}

export function saveHistory(root: string, name: string, doc: GedDocument, overwrite = false): { path: string; bak?: string } {
  const target = resolveHistoryFile(root, name);
  if (target.exists && !overwrite) throw new HistoryError('檔案已存在，請確認是否覆蓋', 409, 'FILE_EXISTS', target.fileName);
  try {
    return writeGedrel(target.filePath, doc, { overwrite });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EEXIST') throw new HistoryError('檔案已存在，請確認是否覆蓋', 409, 'FILE_EXISTS', target.fileName);
    throw e;
  }
}
