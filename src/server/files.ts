import fs from 'node:fs';
import path from 'node:path';
import { bakDir } from './paths.js';
import { loadDocument, saveDocument } from '../domain/schema.js';
import { normalizeFileName } from '../domain/fileName.js';
import type { GedDocument } from '../domain/types.js';

export const writeGedrel = (filePath: string, doc: GedDocument): { path: string; bak?: string } => {
  const abs = path.resolve(filePath);
  if (!abs.toLowerCase().endsWith('.gedrel')) throw new Error('只能寫入 .gedrel 檔');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const json = saveDocument({ ...doc, fileName: normalizeFileName(path.basename(abs)) });
  loadDocument(json);
  let bak: string | undefined;
  if (fs.existsSync(abs)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    bak = path.join(bakDir(), `${path.basename(abs, '.gedrel')}.${stamp}.gedrel.bak`);
    fs.copyFileSync(abs, bak);
    pruneBak(path.basename(abs, '.gedrel'), doc.bakKeep || 3);
  }
  const tmp = abs + '.tmp';
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, abs);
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
