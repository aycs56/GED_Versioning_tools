import ExcelJS from 'exceljs';
import { linkedJobName } from '../domain/releaseTrm.js';
import type { SheetCell, WorkbookCells } from '../domain/sheetImport.js';
import { importGedSheet, type SheetImportResult } from '../domain/sheetImport.js';

type CellObj = {
  formula?: string;
  sharedFormula?: string;
  result?: unknown;
  text?: string;
  hyperlink?: string;
  richText?: Array<{ text?: string }>;
  error?: string;
};

export const cellValueToText = (val: unknown, depth = 0): string => {
  if (val == null || val === '') return '';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'string') return val;
  if (typeof val !== 'object' || depth > 5) return '';
  const o = val as CellObj;
  if (Array.isArray(o.richText)) return o.richText.map(x => x.text || '').join('');
  if (typeof o.text === 'string' && o.text) return o.text;
  if (o.text && typeof o.text === 'object') {
    const nested = cellValueToText(o.text, depth + 1);
    if (nested) return nested;
  }
  if (Object.prototype.hasOwnProperty.call(o, 'result') && o.result != null && o.result !== '') {
    const nested = cellValueToText(o.result, depth + 1);
    if (nested) return nested;
  }
  if (typeof o.hyperlink === 'string' && o.hyperlink) return o.hyperlink;
  return '';
};

const cellText = (cell: ExcelJS.Cell, sitColumn: boolean): SheetCell => {
  const raw = cell.value;
  const fromObj = raw && typeof raw === 'object'
    ? String((raw as CellObj).formula || (raw as CellObj).sharedFormula || '')
    : '';
  const formulaRaw = cell.formula || fromObj;
  const f = formulaRaw ? '=' + String(formulaRaw).replace(/^=/, '') : undefined;
  const v = cellValueToText(raw);
  const value: SheetCell = f ? { v, f } : { v };
  if (sitColumn) {
    const result = (raw as CellObj | null)?.result as CellObj | undefined;
    const href = cell.hyperlink || result?.hyperlink || f?.match(/^=HYPERLINK\(\s*"([^"]+)"\s*[,;]/i)?.[1];
    const job = linkedJobName(v, href);
    if (job) value.linkedJob = job;
  }
  return value;
};

export const workbookFileToCells = async (file: string | Buffer): Promise<WorkbookCells> => {
  const wb = new ExcelJS.Workbook();
  if (typeof file === 'string') await wb.xlsx.readFile(file);
  else await wb.xlsx.load(file as unknown as ArrayBuffer);
  const out: WorkbookCells = {};
  wb.eachSheet(sheet => {
    const hasSitJobs = /^(ReleaseTRM|SIT_UAT)$/i.test(sheet.name.replace(/\s+/g, ''));
    const rows: SheetCell[][] = [];
    sheet.eachRow({ includeEmpty: true }, (row, n) => {
      while (rows.length < n) rows.push([]);
      const arr: SheetCell[] = [];
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        while (arr.length < col) arr.push({ v: '' });
        arr[col - 1] = cellText(cell, hasSitJobs && col === 4);
      });
      rows[n - 1] = arr;
    });
    out[sheet.name] = rows;
  });
  return out;
};

export const importXlsx = async (file: string | Buffer): Promise<SheetImportResult> => {
  const cells = await workbookFileToCells(file);
  return importGedSheet(cells);
};
