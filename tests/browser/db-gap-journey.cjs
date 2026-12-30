// Accept an installed Playwright Browser, as the other browser journeys do.
// All network requests stay in this isolated context; no live server or Jenkins.
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function dbGapJourney(browser, root) {
  const jobs = ['Draw Center V2 Patch DB', 'Future Service DB Patch', 'LGS DB', 'Draw Admin DB', 'GRD Admin DB', 'CBS MySQL DB'];
  const fixture = {
    rt: jobs.map(job => ({ a: 'DEV ' + job, b: '', c: '', d: 'SIT ' + job, e: '' })),
    su: jobs.map(job => ({ alias: job, sit: 'SIT ' + job, uat: 'UAT ' + job, wl: false, incl: true, uatNo: '', p: null, scriptEnvs: {} })),
    envs: [{ name: 'DCS', url: 'https://jenkins.example.test/', wlL: '', vnL: '', wlS: '', vnS: '', rows: [
      { bind: 0, group: 'DCS', prod: 'Draw Center DB', wl: '', vn: '', remark: '', upload: '', sort: 1, manual: '', noRb: true }
    ] }]
  };
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const errors = [], unexpected = [], results = [];
  const html = {
    '/': await fs.readFile(path.join(root, 'app/index.html')),
    '/design': await fs.readFile(path.join(root, 'docs/ai-team/design/release-tool-design.html'))
  };
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = value => route.fulfill({ contentType: 'application/json', body: JSON.stringify(value) });
    if (url.hostname !== 'ged-qa.test') { unexpected.push(url.href); return route.abort(); }
    if (html[url.pathname]) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html[url.pathname] });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'memory-qa', live: false, jenkinsBase: 'https://jenkins.example.test/job/' });
    if (url.pathname === '/api/templates') return json({ ok: true });
    unexpected.push(url.pathname);
    return route.abort();
  });
  try {
    for (const [kind, route] of [['product', '/'], ['design', '/design']]) {
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('https://ged-qa.test' + route);
      if (kind === 'product') {
        await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
        await require('./jenkins-fixture.cjs')(page);
      }
      // Supply a blank template; all version/script edits below use real cells.
      await page.evaluate(data => {
        rt = data.rt; su = data.su; envs = data.envs; envIdx = 0;
        document.querySelector('#credState').className = 'badge b-ok';
        renderRt(); renderSu(); renderEnv(); renderOut();
      }, fixture);
      const edit = async (row, key, value) => {
        await page.locator('[data-nav="releasetrm"]').click();
        await page.locator(`#rtGrid tbody tr[data-i="${row}"] [data-k="${key}"]`).fill(value);
      };
      const sit = async () => { await page.locator('[data-nav="situat"]').click(); await page.locator('#onlyThis').check(); };
      await edit(0, 'b', '112');
      await edit(0, 'c', 'TCG_DRAW_DCS_V2-v1.25.3.lst');
      await edit(0, 'e', '61 64');
      await sit();
      const actual = {
        visibleRows: await page.locator('#suGrid tbody tr').count(),
        blockedRows: await page.locator('#suGrid tbody tr.gap-block').count(),
        gaps: await page.locator('#gapCount').textContent(),
        pushDisabled: await page.locator('#btnPushAll').isDisabled()
      };
      assert.deepEqual(actual, { visibleRows: 1, blockedRows: 0, gaps: '1', pushDisabled: false }, kind + ': only the filled Draw Center row participates');
      assert.match(await page.locator('#suGrid tbody tr').innerText(), /64/);
      assert.match(await page.locator('#suCallouts').innerText(), /1 份腳本尚未選擇/);
      assert.match(await page.locator('#suCallouts').innerText(), /1 列有版號但尚未有 UAT No/);
      await page.screenshot({ path: path.join(root, 'docs/ai-team/qa/screenshots', `db-gap-${kind}.png`), animations: 'disabled' });
      await page.locator('#btnGaps').click();
      assert.match(await page.locator('#mBody').innerText(), /阻擋 0、提醒 1/);
      assert.doesNotMatch(await page.locator('#mBody').innerText(), /DB 類無腳本/);
      await page.locator('#mFoot button').click();
      await page.locator('#onlyThis').uncheck();
      assert.equal(await page.locator('#suGrid tbody tr.dim').count(), 5);
      assert.equal(await page.locator('#suGrid tbody tr.gap-block').count(), 0);
      // A future, otherwise unrelated DB job is checked using its own data.
      await edit(1, 'c', 'future.lst');
      await sit();
      assert.equal(await page.locator('#suGrid tbody tr').count(), 2);
      assert.match(await page.locator('#suGrid tr[data-i="1"]').innerText(), /DB 有腳本但無版本號/);
      assert.equal(await page.locator('#btnPushAll').isDisabled(), true);
      await edit(1, 'c', '');
      await edit(1, 'b', '7');
      await sit();
      assert.match(await page.locator('#suGrid tr[data-i="1"]').innerText(), /DB 類無腳本/);
      await edit(1, 'b', '');
      await edit(1, 'e', '8');
      await edit(1, 'c', 'N/A');
      await sit();
      assert.match(await page.locator('#suGrid tr[data-i="1"]').innerText(), /DB 類無腳本/);
      // The filter removes this row immediately; verify the visible result
      // instead of asking setChecked to re-read the detached checkbox.
      await page.locator('#suGrid tr[data-i="1"] input[data-f="incl"]').click();
      assert.equal(await page.locator('#suGrid tbody tr').count(), 1);
      assert.equal(await page.locator('#btnPushAll').isDisabled(), false);
      await edit(1, 'e', '');
      await sit();
      await page.locator('#onlyThis').uncheck();
      await page.locator('#suGrid tr[data-i="1"] input[data-f="incl"]').click();
      await page.locator('#onlyThis').check();
      assert.equal(await page.locator('#suGrid tbody tr').count(), 1);
      assert.equal(await page.locator('#gapCount').textContent(), '1');
      // Removing the active row's data must clear its gaps immediately.
      await edit(0, 'b', ''); await edit(0, 'c', ''); await edit(0, 'e', '');
      await sit();
      assert.equal(await page.locator('#suGrid tbody tr').count(), 0);
      assert.equal(await page.locator('#gapCount').textContent(), '0');
      results.push({ kind, initial: actual, perRowChecks: 'passed', clearAndExclude: 'passed' });
      await page.close();
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    return { result: 'passed', browser: browser.version(), results, errors, unexpected };
  } finally { await context.close(); }
};
