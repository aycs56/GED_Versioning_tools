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
        rows[40] = ['DEV A', '1', 'a.lst,b.lst', 'SIT <example>', '84 85 87'];
        rows[60] = ['DEV B', '1', 'N/A', 'SIT <example>', '60 62'];
        const clipboardData = new DataTransfer();
        clipboardData.setData('text/plain', rows.map(row => row.join('\t')).join('\n'));
        cell.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true}));
      });
      const warning = page.locator('#rtCallouts');
      const locate = warning.getByRole('button', {name: /^定位第/});
      const add = warning.getByRole('button', {name: /^新增機器/});
      const start = row => warning.getByRole('button', {name: new RegExp(`新增機器.*第 ${row} 列`)});
      assert.equal(await locate.count(), 2);
      assert.equal(await add.count(), 2);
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

      // 同名 job 也要沿用按下的那一列，並保留原始腳本和版本。
      const snapshot = () => page.evaluate(() => ({qa: rt, jobs: su.length, machines: envs[0].rows.length}));
      const before = await snapshot();
      const alias = page.locator('#machine [name=alias]');
      const uat = page.locator('#machine [name=uat]');
      const next = () => page.locator('#machineNext').click();
      await start(42).press('Enter');
      assert.equal(await page.locator('#machineForm').getAttribute('data-state'), 'step-2');
      assert.equal(await alias.inputValue(), 'DEV A');
      assert.match(await page.locator('#machinePane').innerText(), /第 42 列/);
      assert.match(await page.locator('#machine .machine-summary').innerText(), /a\.lst,b\.lst/);
      assert.ok(await page.locator('#machineBack').isHidden());
      await next();
      assert.match(await page.locator('#machineError').innerText(), /UAT job/);
      await uat.fill('UAT A');
      await next();
      await page.locator('#machine [name=prod]').fill('Temporary');
      await page.locator('#machineCancel').click();
      assert.deepEqual(await snapshot(), before);
      assert.ok(await start(42).evaluate(b => b === document.activeElement));

      await start(62).locator('svg').click();
      assert.equal(await alias.inputValue(), 'DEV B');
      assert.equal(await uat.inputValue(), '');
      await alias.fill('B');
      await uat.fill('UAT B');
      await page.locator('[data-nav=releasetrm]').click();
      page.once('dialog', dialog => dialog.dismiss());
      await start(42).click();
      assert.ok(await warning.isVisible());
      await start(62).click();
      assert.equal(await uat.inputValue(), 'UAT B');
      await next();
      await page.locator('#machine [name=prod]').fill('Machine B');
      assert.deepEqual(await snapshot(), before);
      await next();
      assert.match(await page.locator('#machineResult').innerText(), /沿用 QA ReleaseTRM 第 62 列/);
      assert.deepEqual(await snapshot(), {qa: before.qa, jobs: before.jobs + 1, machines: before.machines + 1});
      assert.deepEqual(await page.evaluate(() => {
        const job = su.at(-1), machine = envs[0].rows.at(-1);
        return [job.sit, job.alias, job.uat, machine.prod, machine.bind];
      }), ['SIT <example>', 'B', 'UAT B', 'Machine B', before.jobs]);
      await page.locator('#machineResult [data-show=qa]').click();
      assert.equal(await warning.textContent(), '');
      assert.equal(await page.locator('#rtGrid tr.insert-target').getAttribute('data-i'), '60');

      // 原列在引導期間被修改，禁止寫入過時資料。保留原本 SIT_UAT 批次新增入口。
      const version = page.locator('#rtGrid tr[data-i="11"] [data-k="e"]');
      await version.fill('88');
      assert.equal(await locate.count(), 1);
      assert.equal(await add.count(), 1);
      await start(13).click();
      await uat.fill('UAT later');
      await next();
      await page.locator('[data-nav=releasetrm]').click();
      await page.locator('#rtGrid tr[data-i="11"] [data-k="d"]').fill('SIT changed');
      const changed = await snapshot();
      await page.locator('[data-nav=machine]').click();
      await next();
      assert.ok(await warning.isVisible());
      assert.deepEqual(await snapshot(), changed);
      await version.fill('');
      assert.equal(await warning.textContent(), '');
      await version.fill('88');
      await start(13).click();
      await uat.fill('UAT changed');
      await next();
      await page.locator('[data-nav="situat"]').click();
      await page.getByRole('button', {name: '新增對應列'}).click();
      const batched = await snapshot();
      assert.equal(batched.jobs, changed.jobs + 1);
      await page.locator('[data-nav=machine]').click();
      await next();
      assert.ok(await page.locator('#releasetrm').isVisible());
      assert.deepEqual(await snapshot(), batched, '批次補上對應後，原草稿不能再次新增');
      assert.equal(await warning.textContent(), '');
      assert.equal(await page.locator('#kpiRtMiss').textContent(), '0');
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
