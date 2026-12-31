const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function userFlowJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
  const errors = [];
  try {
    await context.route('**/*', route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin, 'https://ged-qa.test');
      if (pathname === '/') return route.fulfill({ path: path.join(root, 'app/index.html') });
      if (pathname.endsWith('/ged-mark.svg')) return route.fulfill({ path: path.join(root, 'app/assets/ged-mark.svg') });
      if (pathname === '/api/session') return route.fulfill({ json: { csrf: 'fixture', jenkinsBase: 'https://uat.test/', jiraDraftTemplates: true } });
      if (pathname === '/api/templates') return route.fulfill({ json: { ok: true } });
      if (pathname === '/api/history') return route.fulfill({ json: { directory: 'fixture', files: [] } });
      if (pathname.startsWith('/api/')) errors.push(route.request().method() + ' ' + pathname);
      return route.fulfill({ status: 404, body: '' });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('https://ged-qa.test/#flow');
    await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    const flow = page.locator('#flow');
    const showFlow = () => page.getByRole('button', { name: '使用者流程圖', exact: true }).click();
    assert.ok(await flow.getByRole('heading', { name: '使用者流程圖' }).isVisible());
    assert.equal(await flow.locator('[data-journey]').count(), 15);
    assert.deepEqual(await flow.locator('.journey-step').allTextContents(), ['1', '2', '3', '4']);
    for (const width of [800, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      const rows = await flow.locator('.journey > li').evaluateAll(items => items.map(row => {
        const marker = row.querySelector('.journey-step').getBoundingClientRect();
        const card = row.querySelector('.card').getBoundingClientRect();
        const box = row.getBoundingClientRect();
        const before = getComputedStyle(row, '::before'), after = getComputedStyle(row, '::after');
        return {
          centerOffset: (marker.top + marker.bottom - card.top - card.bottom) / 2,
          gapAbove: before.content === 'none' ? null : marker.top - (box.bottom - parseFloat(before.bottom)),
          gapBelow: after.content === 'none' ? null : box.top + parseFloat(after.top) - marker.bottom,
          right: card.right
        };
      }));
      rows.forEach((row, i) => {
        assert.ok(Math.abs(row.centerOffset) <= 0.5);
        assert.ok(i === 0 ? row.gapAbove === null : Math.abs(row.gapAbove - 6) < 0.5);
        assert.ok(i === rows.length - 1 ? row.gapBelow === null : Math.abs(row.gapBelow - 6) < 0.5);
        assert.ok(row.right <= width);
      });
    }
    for (const target of ['templates', 'releasetrm', 'situat', 'env']) {
      await showFlow();
      await flow.locator('[data-journey="' + target + '"]').click();
      assert.ok(await page.locator('#' + target).isVisible());
    }
    for (const [target, title] of Object.entries({ open: '開啟舊檔', import: '匯入 Google Sheet', save: '儲存', 'save-template': '儲存為整包模板' })) {
      await showFlow();
      await flow.locator('[data-journey="' + target + '"]').click();
      const dialog = page.getByRole('dialog', { name: new RegExp(title) });
      await dialog.getByRole('button', { name: '取消', exact: true }).click();
    }
    const tabs = page.locator('#outTabs');
    for (const target of ['preview', 'trm', 'templates', 'pso', 'tg', 'qa', 'prod']) {
      await showFlow();
      await flow.locator('[data-output-tab="' + target + '"]').press('Enter');
      const active = tabs.locator('[aria-selected=true]');
      assert.equal(await active.getAttribute('data-otab'), target);
      assert.ok(await active.evaluate(el => el === document.activeElement));
      assert.ok(await page.locator('#otab-' + target).isVisible());
    }
    assert.deepEqual(await tabs.locator('span[aria-hidden=true]').allTextContents(), ['①', '➁', '➂', '④', '⑤', '⑥', '⑦']);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
};
