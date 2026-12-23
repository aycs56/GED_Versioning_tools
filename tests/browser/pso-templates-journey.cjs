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
      'Job Steps:', '1. FarmH1', '2. Farm1', '3. Farm1(B2B)', '4. Farm2', '5. Farm3', '6. Farm4',
      '7. Farm5', '8. Farm6', '9. Farm7', '10. FarmS2', '',
      'After Step 1 is deployed, please wait for my confirmation before proceeding with Steps 2-10.', 'Thanks!'
    ].join('\n');
    const messages = [
      ["Hi @psoPH  help to upload the ticket, don't deploy, thanks"],
      ['Hi @psoPH  help to execute the section: '],
      ['Hi @psoPH  help to execute the ticket, thanks.'],
      [steps, 'Hi @psoPH   Please continue execute step [ ]'],
      ['HI @psoPH How about the status now?'],
      ['HI @psoPH Please restart  [ ]   Weblogic'],
      ['HI @psoPH help to rollback the job [ ]'],
      ['Hi @psoPH,\n\nPlease refresh the ticket and re-upload the files. Once completed, please rerun the deployment job [ ]. Thank you.',
        'Hi @psoPH,\n\nPlease refresh the ticket and re-upload the files. Once completed, please rerun the deployment job Farm1. Thank you.']
    ];
    for (const route of ['/', '/design']) {
      const page = await context.newPage();
      await page.goto('http://ged-qa.test' + route);
      await page.locator('[data-nav="output"]').click();
      const pso = page.getByRole('tab', { name: '步驟 4，PSO執行常用訊息模板', exact: true });
      await pso.click();
      assert.equal(await pso.getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#otab-preview').isVisible(), false);
      const groups = page.locator('#otab-pso details');
      assert.equal(await groups.count(), messages.length);
      assert.equal(await groups.nth(2).locator('summary').textContent(), '模板3：請直接執行此單');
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
      const edited = messages.at(-1)[0].replace('[ ]', 'Sample Job');
      await last.getByRole('textbox', { name: '指定 Job' }).fill(edited);
      await page.getByRole('tab', { name: '模板與審批訊息' }).click();
      assert.equal(await page.locator('#otab-pso').isVisible(), false);
      await pso.click();
      await last.getByRole('button', { name: '複製指定 Job' }).click();
      assert.equal(await page.evaluate(() => window.copiedMessage), edited);
      await page.getByRole('tab', { name: '預覽與複製' }).click();
      assert.equal(await page.locator('#otab-preview').isVisible(), true);
      const farm = name => page.locator('#outEnvs [data-farm="' + name + '"]');
      const preview = page.getByRole('tab', { name: '預覽與複製' });
      const firstMessage = page.getByRole('textbox', { name: '首次安排' });
      const copySteps = page.getByRole('button', { name: '複製首次安排' });
      const b2bSort = farm('B2B').getByRole('spinbutton');
      await b2bSort.fill('5');
      await b2bSort.press('Tab');
      for (const name of ['Farm1','Farm2','Farm3','Farm4','Farm5','Farm6','Farm7','FarmS2']) {
        await farm(name).getByRole('checkbox').uncheck();
      }
      await pso.click();
      await page.getByText(/^模板4：安排執行步驟/).click();
      assert.match(await firstMessage.inputValue(), /Job Steps:\n1\. Farm1\(B2B\)\n2\. FarmH1\n\n/);
      assert.match(await firstMessage.inputValue(), /proceeding with Step 2\./);
      await copySteps.click();
      assert.equal(await page.evaluate(() => window.copiedMessage), await firstMessage.inputValue());

      await preview.click();
      await farm('FarmH1').dragTo(farm('B2B'));
      await pso.click();
      assert.match(await firstMessage.inputValue(), /Job Steps:\n1\. FarmH1\n2\. Farm1\(B2B\)\n\n/);
      await firstMessage.fill('Custom PSO instructions');
      await preview.click();
      await farm('FarmH1').getByRole('checkbox').uncheck();
      await pso.click();
      assert.equal(await firstMessage.inputValue(), 'Custom PSO instructions');
      await page.getByRole('button', { name: '還原目前 Farm 排序的預設訊息' }).click();
      assert.match(await firstMessage.inputValue(), /Job Steps:\n1\. Farm1\(B2B\)\n\nThanks!$/);
      await preview.click();
      await farm('B2B').getByRole('checkbox').uncheck();
      await pso.click();
      assert.match(await firstMessage.inputValue(), /Job Steps:\n\nThanks!$/);
      await page.close();
    }
  } finally { await context.close(); }
};
