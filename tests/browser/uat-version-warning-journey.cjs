const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function uatVersionWarningJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], results = [];
  // Literal expectations catch string comparison, equality, and cross-row leakage.
  const cases = [
    { g: '9', h: '10', warn: true }, { g: '10', h: '9', warn: false },
    { g: '10', h: '10', warn: false }, { g: ' 009 ', h: '10', warn: true },
    { g: 'N/A', h: '10', warn: false }, { g: '14', h: '15', warn: true, legacy: true },
    { g: '9', h: '', warn: false }, { g: '9', h: 'X', warn: false }
  ];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = data => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', jenkinsBase: 'https://jenkins.example.test/job/', live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/last-build') return json({ ok: true, number: 11, previousNumber: 10 });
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
      await page.evaluate(({ cases, kind }) => {
        const doc = {
          rt: cases.map((_, i) => ({ a: 'DEV ' + i, b: '11', c: 'N/A', d: 'SIT ' + i, e: '12' })),
          su: cases.map((c, i) => ({ alias: 'Service ' + i, sit: 'SIT ' + i, uat: 'UAT ' + i, wl: false, incl: true, uatNo: c.g, rollbackNo: c.legacy ? undefined : c.h, p: c.legacy ? { uat: 14, rb: 15 } : null, scriptEnvs: {} })),
          envs: [{ name: 'DCS', url: '', wlL: '', vnL: '', wlS: '', vnS: '', rows: [] }]
        };
        if (kind === 'product') applyDoc(doc);
        else { rt = doc.rt; su = doc.su; envs = doc.envs; envIdx = 0; renderRt(); renderSu(); renderEnv(); renderOut(); }
        last['UAT 0'] = { n: 11, previous: 10, r: 'SUCCESS' };
      }, { cases, kind });
      await page.locator('[data-nav="situat"]').click();
      const g = i => page.locator(`#suGrid tr[data-i="${i}"] input[data-f="uatNo"]`);
      const flagged = i => g(i).evaluate(el => el.closest('td').classList.contains('miss'));
      for (let i = 0; i < cases.length; i++) assert.equal(await flagged(i), cases[i].warn, `${kind} row ${i}: H=${cases[i].h}, G=${cases[i].g}`);
      assert.match(await g(0).evaluate(el => el.closest('td').title), /10.*9/);
      assert.equal(await g(0).getAttribute('aria-invalid'), 'true');
      const colors = await g(0).evaluate(el => ({ text: getComputedStyle(el).color, background: getComputedStyle(el.closest('td')).backgroundColor }));
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/uat-version-warning-${kind}.png`), animations: 'disabled' });
      await g(0).fill('12');
      assert.equal(await flagged(0), false, 'editing clears obsolete H and warning');
      await g(0).press('Enter');
      await page.waitForFunction(() => document.querySelector('#suGrid tr[data-i="0"] [data-rollback]').textContent === '10');
      assert.equal(await flagged(0), false, 'new H below G');
      await g(0).fill('8'); await g(0).press('Enter');
      await page.waitForFunction(() => document.querySelector('#suGrid tr[data-i="0"] [data-rollback]').textContent === '10');
      assert.equal(await flagged(0), true, 'async H arrival flags G without a rerender');
      assert.equal(await flagged(1), false, 'neighbor unaffected');
      await g(0).fill(''); await g(0).press('Tab');
      assert.equal(await flagged(0), true, 'existing missing UAT warning remains');
      assert.match(await g(0).evaluate(el => el.closest('td').title), /空白/);
      results.push({ kind, cases: cases.length, asyncRefresh: true, existingMissingWarning: true, colors });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results };
  } finally { await context.close(); }
};
