import { describe, expect, it } from 'vitest';
import { parseDescriptionSitVersion, sitVersionGap } from '../../src/domain/sitVersionGap.js';

describe('description-setter SIT version', () => {
  it('reads the version from the final description-setter line, not other console numbers', () => {
    expect(parseDescriptionSitVersion('Rebuilds build #500\n[description-setter] Description set: SIT service : 【 5 】\nFinished: SUCCESS')).toBe(5);
    expect(parseDescriptionSitVersion('12:30:41 [description-setter] Description set: SIT service : [ 13 ]\r\nFinished: SUCCESS')).toBe(13);
    expect(parseDescriptionSitVersion('[description-setter] Description set: SIT service : 【 5 】\n[description-setter] Description set: SIT service : 【 9 】')).toBe(9);
  });
  it.each([
    ['SIT ICS Server Deployment : 17', 17],
    ['SIT - CBS Server Deployment : 105', 105],
    ['SIT ICS Server Deployment:17, [list] release-v42.lst', 17],
    ['SIT - CBS Server Deployment : 【 105 】', 105],
    ['SIT ICS Server Deployment : [build no.] 17, [list] release-v42.lst', 17],
  ] as const)('reads the version immediately after the deployment label in %s', (description, expected) => {
    const log = '[description-setter] Description set: [sit] 99\r\n12:30:41 [description-setter] Description set: ' + description + '\r\nBuild #41';
    expect(parseDescriptionSitVersion(log)).toBe(expected);
  });
  it.each(['', 'N/A, [list] [42]', 'N/A, [build no.] 42', '0', '-1', '17.5', '17abc', '9007199254740992'])('rejects invalid deployment value "%s" without using another number', value => {
    const log = '[description-setter] Description set: [sit] 99\n[description-setter] Description set: SIT ICS Server Deployment : ' + value + '\nBuild #8';
    expect(parseDescriptionSitVersion(log)).toBeUndefined();
  });
  it('reads the number following the SIT tag on the final description line', () => {
    const log = [
      '[description-setter] Description set: 【 17 】',
      '12:30:41 [description-setter] Description set: [sit] 128',
      'JOB_NAME=Service 37 JAVA21',
      'Finished: SUCCESS'
    ].join('\r\n');
    expect(parseDescriptionSitVersion(log)).toBe(128);
    expect(parseDescriptionSitVersion('[description-setter] Description set: [SIT]129, [list] v2.lst')).toBe(129);
  });
  it.each(['', 'N/A, [list] [42]', '0', '-1', '128.5', '128abc', '9007199254740992'])('rejects invalid SIT value "%s" without falling back to other numbers', value => {
    const log = '[description-setter] Description set: [sit] 127\n[description-setter] Description set: [sit] ' + value + '\nBuild #18';
    expect(parseDescriptionSitVersion(log)).toBeUndefined();
  });
  it('reads DB build-no descriptions without confusing script filename versions', () => {
    expect(parseDescriptionSitVersion('[description-setter] Description set: [build no.] 197, [list] release-v2.56.3.lst')).toBe(197);
    expect(parseDescriptionSitVersion('[description-setter] Description set: [BUILD NO.]173,[list] one-v5.lst,two-v7.lst')).toBe(173);
    expect(parseDescriptionSitVersion('[description-setter] Description set: [build no.] N/A, [list] release-v999.lst')).toBeUndefined();
  });
  it.each(['Rebuilds build #5', 'Description set: 【 5 】', '[description-setter] Description set: version 5', '[description-setter] Description set: 【 -1 】', '[description-setter] Description set: 【 9007199254740992 】', '[description-setter] Description set: 【 5 】\n[description-setter] Description set: N/A'])('does not invent a version for %s', consoleText => {
    expect(parseDescriptionSitVersion(consoleText)).toBeUndefined();
  });
});

describe('SIT E-column gap warning', () => {
  it.each([[79, '80', false], [79, '83', false], [79, '84', true], [79, '79', false], [79, '78', true]])('compares deployed X=%s with release E=%s', (x, e, warning) => {
    expect(sitVersionGap(x, e)).toEqual({ delta: Number(e) - x, warning });
  });
  it.each(['', ' ', 'N/A', '1.5', '-1', '9007199254740992'])('ignores invalid E value %s', e => {
    expect(sitVersionGap(10, e)).toBeUndefined();
  });
});
