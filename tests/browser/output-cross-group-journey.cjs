const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function outputCrossGroupJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], results = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', credSet: false, live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    errors.push(url.pathname); return route.abort();
  });
  const panelsOf = text => [...text.matchAll(/\*\* \{panel:title=Deployment ([^\n]+) Start\}\n([\s\S]*?)\n\{panel\}/g)].map(m => ({ title: m[1], body: m[2] }));
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
      await page.evaluate(() => {
        rt = [{ a: 'DEV CN', b: '40', c: 'N/A', d: 'SIT CN', e: '45' }, { a: 'DEV VN', b: '30', c: 'N/A', d: 'SIT VN', e: '37' }];
        su = ['CN', 'VN'].map((name, i) => ({ alias: name, sit: 'SIT ' + name, uat: 'UAT ' + name, wl: true, incl: true, uatNo: i ? '10' : '450', rollbackNo: i ? '9' : '16', p: null, scriptEnvs: {} }));
        const row = (prod, group, bind, vn) => ({ bind, group, prod, wl: '', vn, remark: '', upload: '', sort: 1, manual: '', noRb: false });
        const env = (name, rows) => ({ name, url: 'https://jenkins.example.test/', wlL: 'B2B Weblogic', vnL: 'B2B LGS VN Weblogic', wlS: 'B2B Weblogic', vnS: 'B2B LGS VN Weblogic', rows });
        envs = [
          env('CN B2B', [row('B2B Lotto CN BO Deploy', 'LottoCN.B2B', 0, 'B2B-LGS-GWBO01')]),
          env('VN B2B', [row('B2B Lotto VN BO Deploy', 'LottoVN.B2B', 1, 'B2B-LGS-GWBO01'), row('Other Target Deploy', 'LottoVN.B2B', 1, 'B2B-LGS-CN01-A')]),
          env('CN Farm1', [row('Farm1 Job', 'LottoCN.Farm1', 0, 'B2B-LGS-GWBO01')])
        ];
        envIdx = 0;
        OUT_ENVS.forEach((name, i) => { outSel[name] = { on: ['B2B', 'Farm1'].includes(name), sort: name === 'B2B' ? 0 : i + 1 }; });
        renderRt(); renderSu(); renderEnv(); renderOut();
        window.copied = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => window.copied.push(text) } });
      });
      await page.locator('[data-nav="output"]').click();
      await page.locator('[data-mode="W"]').click();
      await page.locator('#btnCopyAll').click();
      const all = await page.evaluate(() => window.copied.at(-1));
      assert.equal(all, await page.locator('#outPre').textContent());
      await page.locator('#btnCopyEach').click();
      const each = [];
      for (const farm of ['B2B', 'Farm1']) {
        await page.locator(`[data-ce="${farm}"]`).click();
        each.push(await page.evaluate(() => window.copied.at(-1)));
      }
      assert.equal(all, each.join('\n'));
      const b2bHeading = '* Execute on Farm1(B2B) Jenkins（https://jenkins.example.test/）';
      assert.equal(each[0].split('\n')[0], b2bHeading);
      assert.equal(each[1].split('\n')[0], '* Execute on Farm1 Jenkins（https://jenkins.example.test/）');
      assert.doesNotMatch(all, /\n[\t ]*\n/);
      const panels = panelsOf(each[0]);
      assert.deepEqual(panels.map(p => p.title), ['B2B-LGS-GWBO01', 'B2B-LGS-CN01-A']);
      assert.match(panels[0].body, /\| B2B Lotto CN BO Deploy\| Y\| 45\| 16\| 450\|/);
      assert.match(panels[0].body, /\| B2B Lotto VN BO Deploy\| Y\| 37\| 9\| 10\|/);
      assert.equal(panels[0].body.match(/B2B LGS VN Weblogic Stop/g).length, 1);
      assert.equal(panels[0].body.match(/B2B LGS VN Weblogic Start/g).length, 1);
      assert.equal(panels[0].body.includes('| Other Target Deploy|'), false);
      assert.equal(panels[0].body.includes('| Farm1 Job|'), false);
      assert.equal(panelsOf(each[1])[0].body.includes('| Farm1 Job|'), true);
      assert.equal(panelsOf(each[1])[0].body.includes('| B2B Lotto VN BO Deploy|'), false);
      assert.doesNotMatch(all, /\* Execute[^\n]*\n\s*\n/);
      await page.locator('#mFoot button').click();
      await page.screenshot({ path: path.join(root, `docs/ai-team/qa/screenshots/output-cross-group-${kind}.png`), animations: 'disabled' });
      await page.locator('[data-mode="V"]').click();
      await page.locator('#btnCopyAll').click();
      const normal = await page.evaluate(() => window.copied.at(-1));
      assert.equal(normal.split('\n')[0], b2bHeading);
      assert.match(normal, /\* Deployment LottoCN.B2B Start/);
      assert.match(normal, /\* Deployment LottoVN.B2B Start/);
      results.push({ kind, crossGroupB2B: 'passed', copyAllAndEach: 'passed', versionsPreserved: true, differentEnvironmentsSeparate: true, generalGroupsPreserved: true });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), results, externalRequests: 0 };
  } finally { await context.close(); }
};
