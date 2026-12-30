const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function rollbackCompatibilityJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], requests = [], results = [];
  let oldBackend = true;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = data => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', jenkinsBase: 'https://jenkins.example.test/job/', live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/last-build') {
      requests.push(route.request().postDataJSON());
      return json(oldBackend ? { ok: true, number: 13 } : { ok: true, number: 13, previousNumber: 12 });
    }
    errors.push(url.pathname); return route.abort();
  });
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('https://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') {
        await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
        await require('./jenkins-fixture.cjs')(page);
      }
      await page.evaluate(kind => {
        const rows = ['alias', 'sit', 'uat', 'normal'].map((field, i) => {
          const row = { alias: 'Future ' + i, sit: 'SIT ' + i, uat: 'UAT ' + i, wl: false, incl: true, uatNo: '24', rollbackNo: i < 3 ? '999' : undefined, p: null, scriptEnvs: i < 3 ? { DCS: 'patch.lst' } : {} };
          if (field !== 'normal') row[field] += ' - db Patch';
          return row;
        });
        const doc = {
          rt: rows.map((r, i) => ({ a: 'DEV', b: '63', c: i < 3 ? 'patch.lst' : 'N/A', d: r.sit, e: '64' })), su: rows,
          envs: [{ name: 'DCS', url: '', wlL: '', vnL: '', wlS: '', vnS: '', rows: rows.map((_, i) => ({ bind: i, group: 'DCS', prod: 'Service' + i, wl: '', vn: '', remark: '', upload: '', sort: i, manual: '', noRb: false })) }]
        };
        if (kind === 'product') applyDoc(doc);
        else { rt = doc.rt; su = doc.su; envs = doc.envs; envIdx = 0; renderRt(); renderSu(); renderEnv(); renderOut(); }
        last['UAT 3'] = { n: 13, previous: 12, r: 'SUCCESS' };
      }, kind);
      await page.locator('[data-nav="situat"]').click();
      const g = i => page.locator(`#suGrid tr[data-i="${i}"] [data-f="uatNo"]`);
      const h = i => page.locator(`#suGrid tr[data-i="${i}"] [data-rollback]`);
      const before = requests.length;
      for (let i = 0; i < 3; i++) {
        assert.equal(await h(i).textContent(), 'X', 'DB ignores saved rollback number');
        assert.equal(await g(i).evaluate(el => el.closest('td').classList.contains('miss')), false);
        await g(i).fill('25'); await g(i).press('Enter'); await g(i).press('Tab');
        assert.equal(await h(i).textContent(), 'X');
      }
      assert.equal(requests.length, before, 'DB manual entry performs no lookup');
      await g(3).fill('14'); await g(3).press('Enter');
      if (kind === 'product') {
        await page.waitForFunction(() => document.querySelector('#suGrid tr[data-i="3"] [data-rollback]').textContent === '請重啟服務', null, { timeout: 2500 });
        assert.match(await h(3).getAttribute('title'), /先儲存.*重新啟動/);
        assert.equal(await g(3).inputValue(), '14');
        oldBackend = false;
        await g(3).press('Enter');
      }
      await page.waitForFunction(() => document.querySelector('#suGrid tr[data-i="3"] [data-rollback]').textContent === '12');
      assert.equal(await g(3).inputValue(), '14');
      await g(3).press('Tab');
      if (kind === 'product') await page.waitForFunction(() => !document.querySelector('#toast').classList.contains('on'));
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/rollback-compatibility-${kind}.png`), animations: 'disabled' });
      await page.locator('[data-nav="env"]').click();
      assert.equal(await page.locator('#envGrid tbody tr').first().locator('td.ro.mono').nth(1).textContent(), 'X');
      assert.match(await page.evaluate(() => genEnv('DCS', 'V')), /\| Service0\| Y\| 64\| X\| 25\|/);
      results.push({ kind, dbNoLookup: true, oldNumbersIgnored: true, normalRollback: '12', output: true });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results };
  } finally { await context.close(); }
};
