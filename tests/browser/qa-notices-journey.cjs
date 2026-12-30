const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function qaNoticesJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 940 }, serviceWorkers: 'block' });
  const errors = [];
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copiedMessage = text; } }
    }));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, 'https://ged-qa.test');
      if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'app/index.html') });
      if (url.pathname === '/design') return route.fulfill({ path: path.join(root, 'docs/ai-team/design/release-tool-design.html') });
      if (url.pathname.endsWith('.svg')) return route.fulfill({ path: path.join(root, 'app/assets/ged-mark.svg') });
      if (url.pathname === '/api/session') return route.fulfill({ json: { csrf: 'fixture' } });
      if (url.pathname === '/api/templates') return route.fulfill({ json: { ok: true } });
      errors.push(url.pathname);
      return route.abort();
    });
    for (const route of ['/design', '/']) {
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('https://ged-qa.test' + route);
      if (route === '/') await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
      await page.locator('[data-nav="output"]').click();
      await page.locator('[name="farmGroup"][value="lottery"]').check();
      const qaTab = page.getByRole('tab', { name: '步驟 6，通知QA協助測試', exact: true });
      assert.equal(await qaTab.count(), 1);
      await qaTab.click();
      const qa = page.getByRole('tabpanel', { name: '步驟 6，通知QA協助測試' });
      const fields = qa.getByRole('textbox');
      assert.equal(await fields.count(), 2);
      for (const [i, farm] of ['FarmH1', 'Farm1'].entries()) {
        const text = 'HI QA ' + farm + ' 已上生產完成，請協助Sanity test';
        assert.equal(await fields.nth(i).inputValue(), text);
        await qa.getByRole('button', { name: '複製訊息（' + farm + '）' }).press('Enter');
        assert.equal(await page.evaluate(() => window.copiedMessage), text);
      }
      const edit = 'HI QA FarmH1\n請協助測試';
      await fields.first().fill(edit);
      await page.locator('[data-otab="trm"]').click();
      assert.ok(await qa.isHidden());

      const first = page.locator('[data-ticket="0"]'), second = page.locator('[data-ticket="1"]');
      const reminder = 'F1、H1上完版本後，需要請QA協助Sanity test';
      const note = card => card.getByText(reminder, { exact: true });
      const add = farm => page.locator('#trmPalette [data-chip="' + farm + '"]').click();
      assert.equal(await note(first).count(), 0);
      await add('B2B'); // The displayed Farm1(B2B) label must not trigger the Farm1 reminder.
      assert.equal(await note(first).count(), 0);
      await add('FarmH1');
      assert.ok(await note(first).isVisible());
      await add('Farm1');
      assert.equal(await note(first).count(), 1);
      assert.equal(await first.locator('header h3 + .trm-qa-reminder').innerText(), reminder);
      assert.equal(await note(first).evaluate(el => getComputedStyle(el).color), 'rgb(185, 28, 28)');
      assert.ok(!(await first.locator('pre').textContent()).includes(reminder));
      await first.locator('[data-chip="FarmH1"]').click();
      await page.getByRole('button', { name: '移除標籤', exact: true }).click();
      assert.ok(await note(first).isVisible());
      await page.locator('#trmAdd').click();
      assert.equal(await note(second).count(), 0);
      await first.locator('[data-chip="Farm1"]').dragTo(second.locator('[data-drop]'));
      assert.equal(await note(first).count(), 0);
      assert.ok(await note(second).isVisible());
      await second.locator('[data-clear-farms]').click();
      assert.equal(await note(second).count(), 0);
      if (route === '/') {
        await page.evaluate(() => {
          const doc = snapshot();
          Object.assign(doc.trmComposer.tickets[0], { key: 'TRM-100', title: 'Farm1', farms: ['B2B'] });
          Object.assign(doc.trmComposer.tickets[1], { key: 'TRM-101', title: '例行上版', farms: ['FarmH1'] });
          applyDoc(doc);
        });
        assert.equal(await note(first).count(), 0);
        assert.ok(await note(second).isVisible());
      }

      await qaTab.click();
      await qa.getByRole('button').first().click();
      assert.equal(await page.evaluate(() => window.copiedMessage), edit);
      assert.equal(await fields.last().inputValue(), 'HI QA Farm1 已上生產完成，請協助Sanity test');
      await page.evaluate(() => {
        navigator.clipboard.writeText = async () => { throw new Error('clipboard unavailable'); };
        document.execCommand = () => false;
      });
      await qa.getByRole('button').last().click();
      assert.match(await page.locator('#toast').innerText(), /無法複製/);
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
