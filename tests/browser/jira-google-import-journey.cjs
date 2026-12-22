const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function jiraGoogleImportJourney(browser, root) {
  const errors = [], requests = [], results = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  let failImport = false;
  const report = {
    ok: true, rt: [{ a: 'Imported DEV', b: '1', c: 'N/A', d: 'Imported SIT', e: '2' }],
    su: [{ alias: 'Imported', sit: 'Imported SIT', uat: 'Imported UAT', wl: false, incl: true, uatNo: '', p: null, scriptEnvs: {} }],
    envs: [{ name: 'DCS', url: '', wlL: '', vnL: '', wlS: '', vnS: '', rows: [] }],
    stats: { rt: 1, su: 1, envs: 1, machines: 0 }, skippedSecrets: true, issues: []
  };
  const rows = [
    { a: 'B/F_DCS', b: '', c: '', d: '', e: '' },
    { a: 'DEV job', b: 'DEV BUILD #', c: 'Script List', d: 'SIT job', e: 'SIT BUILD #' },
    { a: 'DEV-025 Draw Center V2 Patch DB', b: '112', c: 'a.lst', d: 'SIT - Draw Center', e: '61 64' },
    { a: '工作 [A]|B/#?', b: '1|2', c: 'one\ntwo', d: '', e: '' },
    { a: 'Else', b: ' ', c: '\t', d: '　', e: '' }
  ];
  const normalized = rows.map((r, i) => i === 3 ? {...r, c:'one,two'} : r);
  const sheetUrl = 'https://docs.google.com/spreadsheets/d/example-sheet/edit?usp=sharing#gid=27';
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', credSet: false, googleSheetUrlImport: true, live: false, officialHosts: { rewrite: [{ from: 'https://jenkins-dev.example.local/', to: 'https://dev.example.test/' }] } });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/import') {
      requests.push(route.request().postDataJSON());
      if (failImport) return json({ ok: false, error: '無法下載 Google Sheet（HTTP 403），請確認分享權限。' }, 400);
      return json(report);
    }
    errors.push(url.pathname); return route.abort();
  });
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => !!csrf);
      await page.evaluate(rows => {
        rt = rows; renderRt(); go('releasetrm'); $('#jiraSrc').value = 'TRM-1';
        window.copied = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => window.copied.push(text) } });
      }, rows);
      await page.locator('#btnCopyJira').click();
      const base = 'https://dev-jenkins01.tc168.cloud/job/';
      const expected = [
        '||B/F_DCS|| || || || ||',
        '||DEV job||DEV BUILD #||Script List||SIT job||SIT BUILD #||',
        `|[DEV-025 Draw Center V2 Patch DB|${base}DEV-025%20Draw%20Center%20V2%20Patch%20DB]|112|a.lst|[SIT - Draw Center|${base}SIT%20-%20Draw%20Center]|61 64|`,
        `|[工作 \\[A\\]\\|B/#?|${base}%E5%B7%A5%E4%BD%9C%20%5BA%5D%7CB%2F%23%3F]|1\\|2|one,two| | |`,
        '||Else|| || || || ||'
      ].join('\n');
      assert.equal(await page.evaluate(() => window.copied[0]), expected);
      const button = name => page.locator('#mFoot').getByRole('button', { name, exact: true });
      const open = () => page.locator('[data-act="import"]').click();
      for (const width of [1920, 1440]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : 900 });
        await open();
        assert.deepEqual(await page.locator('#mFoot button').allTextContents(), ['取消', '選擇 xlsx…', '從模板表下載', '從 Google Sheet 網址匯入']);
        assert.equal(await page.locator('.modal').evaluate(el => el.scrollWidth <= el.clientWidth), true);
        assert.equal(await page.locator('#mFoot').evaluate(el => [...el.children].every(b => b.getBoundingClientRect().left >= el.getBoundingClientRect().left && b.getBoundingClientRect().right <= el.getBoundingClientRect().right)), true);
        if (width === 1440) await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/google-import-menu-${kind}.png`), animations: 'disabled' });
        await button('取消').click();
      }
      await open(); await button('從 Google Sheet 網址匯入').click();
      assert.equal(await page.locator('#googleSheetUrl').evaluate(el => el === document.activeElement), true);
      assert.equal(await page.locator('#googleSheetError').isVisible(), false);
      const count = requests.length;
      await button('匯入').click();
      assert.equal(await page.locator('#googleSheetError').isVisible(), true);
      assert.equal(await page.locator('#googleSheetUrl').getAttribute('aria-invalid'), 'true');
      await page.locator('#googleSheetUrl').fill('https://docs.google.com.evil.test/spreadsheets/d/test/edit');
      await page.locator('#googleSheetUrl').press('Enter');
      assert.equal(requests.length, count);
      await page.locator('#googleSheetUrl').fill('  ' + sheetUrl + '  ');
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/google-import-url-${kind}.png`), animations: 'disabled' });
      if (kind === 'product') failImport = true;
      await page.locator('#googleSheetUrl').press('Enter');
      if (kind === 'product') {
        await page.waitForFunction(() => document.querySelector('#googleSheetError')?.textContent.includes('403'));
        assert.equal(await page.locator('#googleSheetUrl').inputValue(), sheetUrl);
        assert.deepEqual(requests.at(-1), { googleUrl: sheetUrl });
        assert.deepEqual(await page.evaluate(() => rt), normalized);
        await page.screenshot({ path: path.join(root, 'docs/ai-team/qa/screenshots/google-import-error-product.png'), animations: 'disabled' });
        failImport = false; await button('匯入').click();
      }
      await page.waitForFunction(() => document.querySelector('#mTitle').textContent === '匯入報告');
      assert.deepEqual(await page.evaluate(() => rt), normalized);
      await button('稍後處理').click();
      assert.deepEqual(await page.evaluate(() => rt), normalized);
      await open(); await button('從 Google Sheet 網址匯入').click();
      await page.locator('#googleSheetUrl').fill(sheetUrl); await button('匯入').click();
      await page.waitForFunction(() => document.querySelector('#mTitle').textContent === '匯入報告');
      await button('套用到目前檔案').click();
      if (kind === 'product') {
        assert.deepEqual(await page.evaluate(() => rt), report.rt);
        assert.equal(await page.evaluate(() => su[0].alias), 'Imported');
        for (const [label, body] of [['從模板表下載', { google: true }], ['選擇 xlsx…', { pick: true }]]) {
          await open(); await button(label).click();
          await page.waitForFunction(() => document.querySelector('#mTitle').textContent === '匯入報告');
          assert.deepEqual(requests.at(-1), body);
          await button('稍後處理').click();
        }
        await page.evaluate(() => { googleSheetUrlImport = false; });
        const before = requests.length;
        await open(); await button('從 Google Sheet 網址匯入').click();
        await page.locator('#googleSheetUrl').fill(sheetUrl); await button('匯入').click();
        assert.match(await page.locator('#googleSheetError').textContent(), /重新執行/);
        assert.equal(requests.length, before, 'old service must never invoke its file picker');
        await button('取消').click();
      }
      results.push({ kind, jiraPayload: 'passed', importMenuAndUrl: 'passed', widths: [1920, 1440] });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results, importRequests: requests.length, externalRequests: 0 };
  } finally { await context.close(); }
};
