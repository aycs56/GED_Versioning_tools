import { describe, expect, it } from 'vitest';
import { dialogScript } from '../../src/server/pickFile.js';

describe('file dialog script', () => {
  it('uses a top-most owner form so the dialog appears in front of the browser', () => {
    const open = dialogScript(false);
    expect(open).toMatch(/OpenFileDialog/);
    expect(open).toMatch(/ShowHelp = \$true/);
    expect(open).toMatch(/TopMost = \$true/);
    expect(open).toMatch(/ShowDialog\(\$form\)/);
    const save = dialogScript(true);
    expect(save).toMatch(/SaveFileDialog/);
    expect(save).toMatch(/CheckFileExists = \$false/);
  });
});
