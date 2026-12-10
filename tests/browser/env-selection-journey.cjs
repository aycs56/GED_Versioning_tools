const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function envSelectionJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], results = [];
  let saved;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', credSet: false, live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/history') return json({ files: saved ? [{ name: 'ENV-SELECT.gedrel' }] : [] });
    if (url.pathname === '/api/save') { saved = route.request().postDataJSON().doc; return json({ ok: true, path: 'D:/qa/ENV-SELECT.gedrel' }); }
    if (url.pathname === '/api/open') return json({ ok: true, path: 'D:/qa/ENV-SELECT.gedrel', doc: saved });
    errors.push(url.pathname); return route.abort();
  });
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
      assert.equal(await page.evaluate(() => envs.every(e => e.rows.every(r => r.incl !== false))), true);
      await page.evaluate(() => {
        rt = ['Live', 'DB Patch', 'DB Script', 'Excluded', 'DB EmptyScript', 'IMS', 'MMC'].map((name, i) => ({ a: 'DEV ' + name, b: '', c: [2, 4].includes(i) ? 'release.lst' : 'N/A', d: 'SIT ' + name, e: [0, 3].includes(i) ? '20' : '' }));
        su = rt.map((r, i) => ({ alias: r.d, sit: r.d, uat: 'UAT ' + i, wl: true, incl: i !== 3, uatNo: '30', rollbackNo: '29', p: null, scriptEnvs: i === 4 ? { Farm1: '  ' } : {} }));
        const row = (prod, bind, manual = '', incl, wl = '') => ({ bind, group: 'Service.Farm1', prod, wl, vn: '', remark: '', upload: '', sort: 1, manual, noRb: false, ...(incl === undefined ? {} : { incl }) });
        envs = [{ name: 'CN Farm1', url: 'https://jenkins.example.test/', wlL: 'General WL', vnL: '', wlS: 'Independent WL', vnS: '', rows: [
          row('Legacy included', 0, '', undefined, 'Machine-A'), row('Unchecked Job', 0, '', false, 'Machine-B'),
          row('M only', 1, 'manual comment', true), row('Both empty', 1, '', true), row('Whitespace', 1, '  ', true),
          row('Script M only', 2, '', true), row('Global excluded', 3, '', true), row('Blank selected script', 4, '', true),
          row('Same binding included', 0, '', true, 'Machine-C'),
          row('IMS FrontEnd Deploy', 5, '[Target] IMS01', true), row('MMC Deploy', 6, 'TCG MMC Upload', true)
        ] }];
        envIdx = 0;
        su.push({ ...su[0], alias: 'Excluded pending Job', uatNo: '' });
        envs[0].rows[1].bind = su.length - 1;
        colW.envGrid = { 1: 310, 2: 155, incl: 110 };
        OUT_ENVS.forEach((name, i) => { outSel[name] = { on: name === 'Farm1', sort: i }; });
        renderRt(); renderSu(); renderEnv(); renderOut();
        window.copied = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => window.copied.push(text) } });
      });
      await page.locator('[data-nav="env"]').click();
      const shown = () => page.locator('#envGrid tbody tr[data-i]').evaluateAll(rows => rows.map(r => +r.dataset.i));
      const incl = i => page.locator(`#envGrid tr[data-i="${i}"] [data-ef="incl"]`);
      assert.deepEqual(await shown(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      assert.equal(await incl(0).isChecked(), true);
      assert.deepEqual(await page.locator('#envGrid th').evaluateAll(ths => [ths[1].style.width, ths[2].style.width, ths[3].style.width]), ['110px', '310px', '155px']);
      await incl(1).check();
      await page.locator('[data-nav="output"]').click();
      assert.equal(await page.locator('#btnCopyAll').isDisabled(), true, 'An included pending Job must still block copy-all');
      await page.locator('[data-nav="env"]').click();
      await incl(1).uncheck();
      await page.locator('#envOnlyThis').check();
      assert.deepEqual(await shown(), [0, 2, 5, 8]);
      await page.locator('[data-component="grid-env"]').evaluate(el => { el.scrollLeft = 0; });
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/env-selection-${kind}.png`), animations: 'disabled' });
      await incl(0).click(); // The filtered row disappears immediately after unchecking.
      assert.deepEqual(await shown(), [2, 5, 8]);
      await page.locator('#envGrid tr[data-i="2"] [data-ef="manual"]').fill('');
      await page.locator('#envStat').click();
      assert.deepEqual(await shown(), [5, 8]);
      assert.equal(await page.evaluate(() => envs[0].rows[2].manual), '');
      await page.locator('[data-nav="output"]').click();
      for (const mode of ['V', 'W']) {
        await page.locator(`[data-mode="${mode}"]`).click();
        assert.equal(await page.locator('#btnCopyAll').isDisabled(), false, 'An excluded pending Job must not block copy-all');
        await page.locator('#btnCopyAll').click();
        const all = await page.evaluate(() => window.copied.at(-1));
        assert.equal(all, await page.locator('#outPre').textContent());
        assert.match(all, /Same binding included/);
        assert.doesNotMatch(all, /Legacy included|Unchecked Job|Machine-A|Machine-B/);
        assert.match(all, /Machine-C/);
        await page.locator('#btnCopyEach').click();
        await page.locator('[data-ce="Farm1"]').click();
        assert.equal(await page.evaluate(() => window.copied.at(-1)), all);
        await page.locator('#mFoot button').click();
      }
      await page.locator('[data-nav="env"]').click();
      await incl(8).click();
      await page.locator('#envGrid tr[data-i="5"] [data-ef="incl"]').click();
      assert.deepEqual(await shown(), []);
      assert.match(await page.locator('#envGrid tbody').textContent(), /沒有符合條件/);
      await page.locator('[data-nav="output"]').click();
      assert.equal(await page.locator('#btnCopyAll').isDisabled(), true);
      await page.locator('[data-nav="env"]').click();
      await page.locator('#envOnlyThis').uncheck();
      await incl(8).check();
      await page.locator('#envOnlyThis').check();
      await page.locator('#btnAddEnvRow').click();
      assert.equal(await page.locator('#envOnlyThis').isChecked(), false);
      assert.equal(await incl(11).isChecked(), true);
      if (kind === 'product') {
        await page.locator('[data-act="save"]').click();
        await page.locator('#saveName').fill('ENV-SELECT');
        await page.locator('#historySave').click();
        await page.waitForFunction(() => !document.querySelector('#scrim').classList.contains('on'));
        assert.equal(saved.envs[0].rows[0].incl, false);
        assert.equal(saved.envs[0].rows[8].incl, true);
        await incl(0).check();
        await page.locator('[data-act="open"]').click();
        await page.locator('#historySelect').fill('ENV-SELECT');
        await page.locator('#historyOptions [role="option"]').click();
        await page.locator('#historyOpen').click();
        await page.locator('#historyOpen').click(); // Confirm replacement of edited fixture.
        await page.waitForFunction(() => !document.querySelector('#scrim').classList.contains('on'));
        await page.locator('[data-nav="env"]').click();
        assert.equal(await incl(0).isChecked(), false);
        assert.equal(await incl(8).isChecked(), true);
        assert.deepEqual(await page.evaluate(() => colW.envGrid), { 1: 310, 2: 155, incl: 110 });
        await page.evaluate(() => {
          const old = JSON.parse(JSON.stringify(snapshot()));
          old.envs.forEach(e => e.rows.forEach(r => delete r.incl));
          applyDoc(old);
        });
        assert.equal(await page.locator('#envGrid [data-ef="incl"]:checked').count(), 12);
      }
      // Runtime selection must not become a permanent template exclusion.
      await page.evaluate(() => {
        envs[0].rows[0].incl = false;
        applyBundle({ id: 'qa', rt: rt.map(r => [r.a, r.b, r.c, r.d, r.e]), su, envs: snapEnvs() }, { remember: false });
      });
      assert.equal(await incl(0).isChecked(), true);
      results.push({ kind, filter: 'checked AND (SIT OR (DB AND M))', originalRowEditing: 'passed', bothOutputModesAndCopyActions: 'passed', legacyWidths: 'passed', fileRoundTrip: kind === 'product' ? 'passed (memory API)' : 'design only', newRowsAndTemplateDefaults: 'passed' });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results, externalRequests: 0 };
  } finally { await context.close(); }
};
