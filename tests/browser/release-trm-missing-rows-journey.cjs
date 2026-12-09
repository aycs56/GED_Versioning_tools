const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function releaseTrmMissingRowsJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const errors = [];
  try {
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.hostname, 'ged-qa.test');
      if (url.pathname === '/') return route.fulfill({path: path.join(root, 'app/index.html')});
      if (url.pathname === '/design') return route.fulfill({path: path.join(root, 'docs/ai-team/design/release-tool-design.html')});
      if (url.pathname.endsWith('.svg')) return route.fulfill({path: path.join(root, 'app/assets/ged-mark.svg')});
      if (url.pathname === '/api/session') return route.fulfill({json: {csrf: 'fixture', jenkinsBase: 'https://uat.example.test/'}});
      if (url.pathname === '/api/templates') return route.fulfill({json: route.request().postDataJSON()});
      throw Error(url.pathname);
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    for (const resource of ['/', '/design']) {
      await page.goto('http://ged-qa.test' + resource);
      if (resource === '/') await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
      await page.locator('#rtGrid tbody [data-k="a"]').first().evaluate(cell => {
        const rows = Array.from({length: 64}, () => ['DEV matched', '1', 'N/A', su[0].sit, '2']);
        rows[0] = ['B/F_DCS'];
        rows[1] = ['DEV job', 'DEV BUILD #', 'Script List', 'SIT job', 'SIT BUILD #'];
        rows[11] = ['DEV later', '', 'N/A', 'SIT later', ''];
        rows[40] = ['DEV A', '1', 'N/A', 'SIT <example>', '84 85 87'];
        rows[60] = ['DEV B', '1', 'N/A', 'SIT <example>', '60 62'];
        const clipboardData = new DataTransfer();
        clipboardData.setData('text/plain', rows.map(row => row.join('\t')).join('\n'));
        cell.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true}));
      });
      const warning = page.locator('#rtCallouts');
      assert.equal(await warning.getByRole('button').count(), 2, `${resource} has one action per missing QA ReleaseTRM row`);
      assert.match(await warning.textContent(), /SIT <example>/);
      assert.equal(await page.locator('#kpiRtMiss').textContent(), '2');

      for (const rowNumber of [42, 62]) {
        const button = warning.getByRole('button', {name: new RegExp(`定位第 ${rowNumber} 列`)});
        if (rowNumber === 42) await button.press('Enter');
        else await button.click();
        assert.equal(await page.locator('#releasetrm').isVisible(), true);
        const focused = page.locator('#rtGrid [data-s]:focus');
        assert.equal(await focused.locator('..').locator('.rn').textContent(), String(rowNumber));
        assert.match(await focused.textContent(), /SIT_UAT 無此列/);
        assert.equal(await focused.evaluate(cell => {
          const { top, bottom } = cell.getBoundingClientRect();
          const grid = cell.closest('.gridwrap').getBoundingClientRect();
          const header = cell.closest('table').tHead.rows[0].cells[0].getBoundingClientRect();
          return top >= Math.max(grid.top, header.bottom) && bottom <= Math.min(grid.bottom, innerHeight);
        }), true, `${resource} row ${rowNumber} is on screen below the sticky header`);
      }

      await page.locator('#rtGrid tr[data-i="60"] [data-k="e"]').fill('');
      assert.equal(await warning.getByRole('button').count(), 1);
      await page.locator('[data-nav="situat"]').click();
      await page.getByRole('button', {name: '新增對應列'}).click();
      await page.locator('[data-nav="releasetrm"]').click();
      assert.equal(await warning.textContent(), '');
      assert.equal(await page.locator('#kpiRtMiss').textContent(), '0');
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
