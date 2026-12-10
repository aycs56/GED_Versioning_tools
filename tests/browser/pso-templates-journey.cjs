const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function psoTemplatesJourney(browser, root) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { window.copiedMessage = value; } }
    }));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.hostname, 'ged-qa.test');
      if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'app/index.html') });
      if (url.pathname === '/design') return route.fulfill({ path: path.join(root, 'docs/ai-team/design/release-tool-design.html') });
      if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ path: path.join(root, 'app/assets/ged-mark.svg') });
      if (url.pathname === '/api/session') return route.fulfill({ json: { csrf: 'fixture' } });
      if (url.pathname === '/api/templates') return route.fulfill({ json: { ok: true } });
      throw Error(url.pathname);
    });
    const steps = [
      'HI @psoPH ', '', 'please execute the deployment following  job steps below.', '', '', '',
      'Job Steps:', '1. Farm2', '2. FarmH1', '3. FarmS2', '4. Farm7', '5. Farm6', '6. Farm5',
      '7. Farm3', '8. Farm1', '9. Farm1(B2B)', '',
      'After Step 1 is deployed, please wait for my confirmation before proceeding with Steps 2-9.', 'Thanks!'
    ].join('\n');
    const messages = [
      ["Hi @psoPH  help to upload the ticket, don't deploy, thanks"],
      ['Hi @psoPH  help to execute the section: '],
      [steps, 'Hi @psoPH   Please continue execute step [ ]'],
      ['HI @psoPH How about the status now?'],
      ['HI @psoPH Please restart  [ ]   Weblogic'],
      ['HI @psoPH help to rollback the job [ ]'],
      ['HI @psoPH,\nCould you please re-execute [ ]  and proceed with the upload and deployment again.\nThank you.',
        'Could you please re-execute Farm1 and proceed with the upload and deployment again.\nThank you.']
    ];
    for (const route of ['/', '/design']) {
      const page = await context.newPage();
      await page.goto('http://ged-qa.test' + route);
      await page.locator('[data-nav="output"]').click();
      const pso = page.getByRole('tab', { name: 'PSO執行常用訊息模板', exact: true });
      await pso.click();
      assert.equal(await pso.getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#otab-preview').isVisible(), false);
      const groups = page.locator('#otab-pso details');
      assert.equal(await groups.count(), messages.length);
      for (const [i, texts] of messages.entries()) {
        const group = groups.nth(i);
        if (await group.getAttribute('open') === null) await group.locator('summary').click();
        const fields = group.getByRole('textbox');
        assert.equal(await fields.count(), texts.length);
        for (const [j, text] of texts.entries()) {
          assert.equal(await fields.nth(j).inputValue(), text);
          await group.getByRole('button').nth(j).click();
          assert.equal(await page.evaluate(() => window.copiedMessage), text);
        }
      }
      const last = groups.last();
      const edited = messages[6][0].replace('[ ]', 'Sample Job');
      await last.getByRole('textbox', { name: '指定 Job' }).fill(edited);
      await page.getByRole('tab', { name: '模板與審批訊息' }).click();
      assert.equal(await page.locator('#otab-pso').isVisible(), false);
      await pso.click();
      await last.getByRole('button', { name: '複製指定 Job' }).click();
      assert.equal(await page.evaluate(() => window.copiedMessage), edited);
      await page.getByRole('tab', { name: '預覽與複製' }).click();
      assert.equal(await page.locator('#otab-preview').isVisible(), true);
      await page.close();
    }
  } finally { await context.close(); }
};
