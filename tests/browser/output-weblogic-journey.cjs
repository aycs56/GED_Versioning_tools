const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function outputWeblogicJourney(browser, root) {
  const errors = [], results = [];
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', credSet: false, googleSheetUrlImport: true, live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    errors.push(url.pathname); return route.abort();
  });
  const panelsOf = text => [...text.matchAll(/\*\* \{panel:title=Deployment ([^\n]+) Start\}\n([\s\S]*?)\n\{panel\}/g)].map(m => ({ title: m[1], body: m[2] }));
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => !!csrf);
      await page.evaluate(() => {
        rt = [{ a: 'DEV Service', b: '10', c: 'N/A', d: 'SIT Service', e: '20' }];
        su = [{ alias: 'Service', sit: 'SIT Service', uat: 'UAT Service', wl: true, incl: true, uatNo: '30', rollbackNo: '29', p: null, scriptEnvs: {} }];
        const machine = (prod, wl, vn = '') => ({ bind: 0, group: 'Service', prod, wl, vn, remark: '', upload: '', sort: 1, manual: '', noRb: false });
        envs = [
          { name: 'CN Farm1', url: 'https://jenkins.example.test/', wlL: 'General WL', vnL: 'General VN', wlS: 'Shared WL', vnS: 'Shared VN',
            rows: [machine('Service A', 'Machine-A'), machine('Service B', 'Machine-A'), machine('Service C', 'Machine-B'), machine('Both', 'Machine-A', 'Machine-A'), machine('Plain', '')] },
          { name: 'VN Farm1', url: 'https://jenkins.example.test/', wlL: 'General WL', vnL: 'General VN', wlS: 'Shared WL', vnS: 'Shared VN', rows: [machine('VN Service', '', 'Machine-A')] },
          { name: 'CN Farm2', url: 'https://jenkins.example.test/', wlL: 'General WL', vnL: 'General VN', wlS: 'Shared WL', vnS: 'Shared VN', rows: [machine('Farm2 Service', 'Machine-C')] }
        ];
        envIdx = 0;
        OUT_ENVS.forEach((name, i) => { outSel[name] = { on: ['Farm1', 'Farm2'].includes(name), sort: i }; });
        renderRt(); renderSu(); renderEnv(); renderOut();
        window.copied = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => window.copied.push(text) } });
      });
      await page.locator('[data-nav="output"]').click();
      const copyAll = async () => { const n = await page.evaluate(() => window.copied.length); await page.locator('#btnCopyAll').click(); await page.waitForFunction(n => window.copied.length > n, n); return page.evaluate(() => window.copied.at(-1)); };
      for (const mode of ['V', 'W']) {
        await page.locator(`[data-mode="${mode}"]`).click();
        const all = await copyAll();
        assert.equal(all, await page.locator('#outPre').textContent());
        assert.doesNotMatch(all, /\* Execute[^\n]*\n\s*\n/);
        assert.match(all, mode === 'W' ? /\* Execute[^\n]*\n\*\* \{panel:title=Deployment Machine-A Start\}/ : /\* Execute[^\n]*\n\* Deployment Service Start/);
        await page.locator('#btnCopyEach').click();
        const each = [];
        for (const farm of ['Farm1', 'Farm2']) {
          await page.locator(`[data-ce="${farm}"]`).click();
          const text = await page.evaluate(() => window.copied.at(-1));
          assert.doesNotMatch(text, /\* Execute[^\n]*\n\s*\n/);
          each.push(text);
        }
        assert.equal(all, each.join(mode === 'W' ? '\n' : '\n\n'), 'copy all and per-environment must use the same formatter');
        if (mode === 'W') {
          assert.doesNotMatch(all, /\n[\t ]*\n/);
          const panels = panelsOf(each[0]);
          assert.deepEqual(panels.map(p => p.title), ['Machine-A', 'Machine-B']);
          for (const job of ['Service A', 'Service B', 'Both', 'VN Service']) assert.equal(panels[0].body.split('| ' + job + '|').length - 1, 1);
          assert.equal(panels[0].body.includes('| Service C|'), false);
          assert.equal(panels[1].body.includes('| Service C|'), true);
          assert.equal(panels.every(p => !p.body.includes('| Plain|')), true);
          assert.equal(each[0].includes('| Plain|'), true);
          assert.deepEqual(panelsOf(each[1]).map(p => p.title), ['Machine-C']);
        } else {
          assert.equal(all.includes('Machine-A,Machine-B'), true);
          assert.equal(all.includes('{panel:'), false);
        }
        await page.locator('#mFoot button').click();
      }
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/output-weblogic-${kind}.png`), animations: 'disabled' });
      await page.locator('[data-nav="env"]').click();
      const input = page.locator('#envGrid tr[data-i="2"] input[data-ef="wl"]');
      await input.fill('Machine-A'); await input.press('Tab');
      await page.locator('[data-nav="output"]').click();
      let text = await copyAll();
      assert.deepEqual(panelsOf(text).map(p => p.title), ['Machine-A', 'Machine-C']);
      assert.equal(panelsOf(text)[0].body.includes('| Service C|'), true);
      await page.locator('[data-nav="env"]').click();
      await page.locator('#envGrid tr[data-i="2"] input[data-ef="wl"]').fill('Machine-D');
      await page.locator('#envGrid tr[data-i="2"] input[data-ef="wl"]').press('Tab');
      await page.locator('[data-nav="output"]').click();
      text = await copyAll();
      assert.deepEqual(panelsOf(text).map(p => p.title), ['Machine-A', 'Machine-D', 'Machine-C']);
      await page.locator('[data-act="import"]').click();
      await page.locator('#mFoot').getByRole('button', { name: '從 Google Sheet 網址匯入', exact: true }).click();
      assert.match(await page.locator('#googleSheetHelp').textContent(), /知道連結的所有人可檢視/);
      for (const width of [1440, 1920]) {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 1080 });
        assert.equal(await page.locator('.modal').evaluate(el => el.scrollWidth <= el.clientWidth), true);
      }
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/output-sharing-help-${kind}.png`), animations: 'disabled' });
      results.push({ kind, modes: ['V', 'W'], copyAllAndEach: 'passed', editRegroups: 'passed', sharingHelp: 'passed' });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results, externalRequests: 0 };
  } finally { await context.close(); }
};
