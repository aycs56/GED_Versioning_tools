import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '../../src/domain/schema.js';
import type { GedDocument } from '../../src/domain/types.js';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-files-'));

const { writeGedrel, readGedrel } = await import('../../src/server/files.js');

const sample = (): GedDocument => ({
  schemaVersion: SCHEMA_VERSION,
  fileName: 'TRM-42634.gedrel',
  jiraSrc: 'TRM-42634',
  rt: [{ a: 'DEV-210', b: '74', c: 'N/A', d: 'SIT LGS', e: '76' }],
  su: [{ alias: 'LGS', sit: 'SIT LGS', uat: 'UAT LGS', wl: true, incl: true, uatNo: '', p: null, scriptEnvs: {} }],
  envs: [],
  outSel: {},
  colWidths: {},
  tplApprove: 'Hi {TRM單號}',
  tplDev: 'check {環境順序}',
  wikiTpl: {
    executeOn: '* Execute on {farm} Jenkins（{url}）',
    deploy: '* Deployment {group} Start',
    deployDb: '* Deployment {group} DB Start',
    group: '** ||{group}||',
    panel: '** {panel:title=Deployment {title} Start}',
    header: '||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||',
    row: '| {prod}| Y| {sit}| {rb}| {uat}| {comment}| {upload}| | {remark}|',
    wl: '|{label} {kind}|Y|X|X|X|{names}|X| | |'
  },
  charLimit: 32767,
  bakKeep: 3
});

describe('writeGedrel / readGedrel', () => {
  let dir = '';
  beforeEach(() => {
    process.env.APPDATA = path.join(tmpRoot, 'appdata');
    dir = fs.mkdtempSync(path.join(tmpRoot, 'w-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('round-trips JSON and does not store credentials', () => {
    const file = path.join(dir, 'TRM-42634.gedrel');
    writeGedrel(file, sample());
    const raw = fs.readFileSync(file, 'utf8');
    expect(raw).not.toMatch(/token|password/i);
    const back = readGedrel(file);
    expect(back.jiraSrc).toBe('TRM-42634');
    expect(back.rt[0].e).toBe('76');
  });

  it('creates missing parent folders', () => {
    const file = path.join(dir, 'nested', 'deep', 'a.gedrel');
    writeGedrel(file, sample());
    expect(fs.existsSync(file)).toBe(true);
  });

  it('keeps a .bak of the previous file and rejects other extensions', () => {
    const file = path.join(dir, 'a.gedrel');
    writeGedrel(file, sample());
    const second = sample();
    second.jiraSrc = 'TRM-43491';
    const out = writeGedrel(file, second);
    expect(out.bak).toBeTruthy();
    expect(fs.existsSync(out.bak!)).toBe(true);
    expect(readGedrel(file).jiraSrc).toBe('TRM-43491');
    expect(() => writeGedrel(path.join(dir, 'a.json'), sample())).toThrow(/\.gedrel/);
  });
});
