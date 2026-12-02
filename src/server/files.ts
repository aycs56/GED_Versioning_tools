import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { bakDir } from './paths.js';
import { loadDocument, saveDocument } from '../domain/schema.js';
import { normalizeFileName } from '../domain/fileName.js';
import type { GedDocument } from '../domain/types.js';

export const writeGedrel = (filePath: string, doc: GedDocument, options: { overwrite?: boolean } = {}): { path: string; bak?: string } => {
  const abs = path.resolve(filePath);
  if (!abs.toLowerCase().endsWith('.gedrel')) throw new Error('只能寫入 .gedrel 檔');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const json = saveDocument({ ...doc, fileName: normalizeFileName(path.basename(abs)) });
  loadDocument(json);
  let bak: string | undefined;
  if (fs.existsSync(abs)) {
    if (options.overwrite === false) throw Object.assign(new Error('檔案已存在，請確認是否覆蓋'), { code: 'EEXIST' });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    bak = path.join(bakDir(), `${path.basename(abs, '.gedrel')}.${stamp}-${randomUUID()}.gedrel.bak`);
    fs.copyFileSync(abs, bak);
  }
  const tmp = abs + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, json, { encoding: 'utf8', flag: 'wx' });
    // Creating the final name must fail atomically if another writer got there first.
    if (options.overwrite === false) fs.linkSync(tmp, abs);
    else fs.renameSync(tmp, abs);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
  if (bak) pruneBak(path.basename(abs, '.gedrel'), Math.max(1, doc.bakKeep || 3));
  return { path: abs, bak };
};

const pruneBak = (stem: string, keep: number) => {
  const files = fs.readdirSync(bakDir())
    .filter(f => f.startsWith(stem + '.') && f.endsWith('.gedrel.bak'))
    .map(f => ({ f, t: fs.statSync(path.join(bakDir(), f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const extra of files.slice(keep)) fs.unlinkSync(path.join(bakDir(), extra.f));
};

export const readGedrel = (filePath: string): GedDocument => {
  const abs = path.resolve(filePath);
  const raw = fs.readFileSync(abs, 'utf8');
  const doc = loadDocument(raw);
  doc.fileName = normalizeFileName(path.basename(abs));
  return doc;
};
