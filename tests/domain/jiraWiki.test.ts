import { describe, expect, it } from 'vitest';
import { releaseTrmToJira } from '../../src/domain/jiraWiki.js';

describe('releaseTrmToJira', () => {
  it('starts from the source Jira cell and uses header markup for DEV job rows', () => {
    const text = releaseTrmToJira('TRM-42634', [
      { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' },
      { a: 'DEV-210 LGS', b: '74', c: 'N/A', d: 'TCG SIT - 10 LGS Deployment', e: '76' }
    ]);
    const lines = text.split('\n');
    expect(lines[0]).toContain('||TRM-42634||');
    expect(lines[1].startsWith('||')).toBe(true);
    expect(lines[2].startsWith('|')).toBe(true);
    expect(lines[2]).toContain('76');
  });

  it('escapes pipes and keeps a space for empty cells', () => {
    const text = releaseTrmToJira('X', [{ a: 'a|b', b: '', c: '', d: '', e: '' }]);
    expect(text).toContain('a\\|b');
    expect(text).toMatch(/\| \|/);
  });
});
