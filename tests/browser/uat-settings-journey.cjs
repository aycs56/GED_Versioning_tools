const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function uatSettingsJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const base = 'https://uat-config.example.test/jenkins/job/team/job/';
  const jobUrl = base + 'UAT%20release';
  const rollbackRequests = [], versionRequests = [], previewRequests = [], pushRequests = [], errors = [];
  const fixture = {
    ok: true, stats: { su: 1, envs: 0, machines: 0, rt: 1 },
    su: [{ alias: 'Release', sit: 'SIT release', uat: 'UAT release', incl: true, scriptEnvs: {} }],
    rt: [{ a: 'DEV release', b: '31', c: 'N/A', d: 'SIT release', e: '31' }],
    envs: [{ name: 'DCS', url: 'https://prod.example.test', rows: [] }]
  };
  let templates;
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.clipboardFixture = value; } } });
  });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, json: body });
    if (url.href === jobUrl) return route.fulfill({ body: 'Mock UAT job' });
    if (url.hostname === 'ged-qa.test') {
      if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'app/index.html') });
      if (url.pathname === '/design') return route.fulfill({ path: path.join(root, 'docs/ai-team/design/release-tool-design.html') });
      if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ path: path.join(root, 'app/assets/ged-mark.svg') });
      if (url.pathname === '/api/session') return json({ csrf: 'fixture', templates,
        live: false, sitVersionCheck: true, sitVersionCheckVersion: 4,
        officialHosts: { jenkinsBase: 'https://seed.example.test/job/', rewrite: [] } });
      if (url.pathname === '/api/templates') return json(templates=route.request().postDataJSON());
      if (url.pathname === '/api/import') return json(fixture);
      if (url.pathname === '/api/sit-version') {
        versionRequests.push(route.request().postDataJSON().url);
        return json({ ok: true, buildNumber: 22, sitVersion: 30 });
      }
      if (url.pathname === '/api/last-build') {
        const body = route.request().postDataJSON();
        assert.deepEqual(body.credential,{user:'uat-fixture',token:'fixture-only'});
        if (body.previous) {
          rollbackRequests.push(body.url);
          return json({ ok: true, number: 22, previousNumber: 19 });
        }
        if (body.url) {
          previewRequests.push(body.url);
          return json({ ok: true, number: 22, result: 'SUCCESS' });
        }
        if (body.probe && body.job === 'UAT probe' && body.base === base) {
          return json({ ok: true, number: 22, msg: '最新建置 #22' });
        }
        return json({ ok: false, msg: '驗證失敗（401）' }, 401);
      }
      if (url.pathname === '/api/push') {
        assert.equal(route.request().postDataJSON().credential.user,'uat-fixture');
        pushRequests.push(route.request().postDataJSON().url);
        return json({ ok: true, newBuild: 23, rollback: 22, msg: '模擬推送成功' });
      }
    }
    errors.push(url.href);
    return route.abort();
  });

  try {
    const page = await context.newPage();
    const watchErrors = p => p.on('pageerror', error => errors.push(error.message));
    watchErrors(page);
    const open = async p => {
      await p.goto('https://ged-qa.test/');
      await p.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
    };
    const go = (p, screen) => p.locator(`[data-nav="${screen}"]`).click();
    const firstRow = p => p.locator('#suGrid tbody tr').first();
    const link = p => firstRow(p).getByRole('link', { name: '開啟連結' });
    const guide = p => p.getByRole('alertdialog', { name: '尚未設定 UAT Jenkins 網址' });
    const importFixture = async p => {
      await p.locator('[data-act="import"]').click();
      await p.getByRole('button', { name: '從模板表下載' }).click();
      await p.getByRole('button', { name: '套用到目前檔案' }).click();
      await go(p, 'situat');
    };

    await open(page);
    await go(page, 'situat');
    await guide(page).waitFor({ timeout: 3000 });
    const settingsButton = guide(page).getByRole('button', { name: '前往設定' });
    assert.equal(await settingsButton.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.app').evaluate(el => el.inert), true);
    await page.keyboard.press('Escape');
    assert.equal(await guide(page).count(), 0);
    assert.equal(await page.locator('[data-nav="situat"]').evaluate(el => el === document.activeElement), true);
    assert.equal(await firstRow(page).getByRole('button', { name: '開啟連結' }).isDisabled(), true);
    await page.locator('#btnCheckSitVersion').click();
    await settingsButton.click();
    assert.equal(await page.locator('#jBase').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('#jBase').inputValue(), 'https://uat-jenkins01.tc168.cloud');
    assert.deepEqual(versionRequests, []);

    await page.locator('#jBase').fill(base);
    await page.locator('#jProbeJob').fill('UAT probe');
    await page.fill('#jUser','uat-fixture'); await page.fill('#jToken','fixture-only');
    await page.click('#btnSaveCred'); await page.waitForSelector('#credState.b-ok');
    await page.locator('#btnProbeLast').click();
    await page.waitForFunction(()=>document.querySelector('#probeState').textContent.includes('#22'));
    await page.click('#saveJenkinsTemplate');
    await page.waitForFunction(()=>!document.querySelector('#saveJenkinsTemplate').disabled);
    assert.equal(templates.tpls[0].releaseTrmJenkins.uat,base);
    await importFixture(page);
    assert.equal(await guide(page).count(), 0);
    assert.equal(await link(page).getAttribute('href'), jobUrl);
    await firstRow(page).getByRole('button', { name: '複製連結' }).click();
    assert.equal(await page.evaluate(() => window.clipboardFixture), jobUrl);
    const [popup] = await Promise.all([page.waitForEvent('popup'), link(page).click()]);
    await popup.waitForURL(jobUrl);
    await popup.close();

    await firstRow(page).getByRole('button', { name: '推送到 UAT…' }).click();
    await page.getByText('POST ' + jobUrl + '/buildWithParameters', { exact: true }).waitFor();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    assert.deepEqual(previewRequests, [jobUrl]);
    assert.deepEqual(pushRequests, []);

    const uatNo = firstRow(page).getByRole('textbox', { name: 'UAT No.' });
    await uatNo.fill('22');
    await uatNo.press('Enter');
    await firstRow(page).getByText('19', { exact: true }).waitFor();
    assert.deepEqual(rollbackRequests, [jobUrl]);
    assert.deepEqual(versionRequests, [jobUrl]);

    await go(page, 'settings');
    await page.locator('#jBase').fill('https://unreachable.example.test/');
    await page.locator('#btnProbeLast').click();
    await page.waitForFunction(()=>document.querySelector('#probeState').textContent.includes('憑證'));
    assert.equal(await page.inputValue('#jUser'),'');
    await importFixture(page);
    assert.equal(await link(page).getAttribute('href'), jobUrl, 'failed probe and importing a workbook preserve the configured base');
    await open(page);
    await go(page, 'settings');
    assert.equal(await page.locator('#jBase').inputValue(), base);
    await go(page, 'situat');
    const rows = await page.locator('#suGrid tbody tr').evaluateAll(elements => elements.map(row => ({
      job: row.querySelector('[data-f="uat"]').value.trim(),
      href: row.querySelector('.uat-links a')?.getAttribute('href'),
      copy: row.querySelector('[data-copy-uat]')?.getAttribute('data-copy-uat')
    })));
    assert.equal(rows.length, 96);
    for (const row of rows) {
      const expected = row.job && !row.job.startsWith('(待填') ? base + encodeURIComponent(row.job) : undefined;
      assert.equal(row.href, expected, row.job);
      assert.equal(row.copy, expected, row.job);
    }
    await importFixture(page);
    assert.equal(await link(page).getAttribute('href'), jobUrl);
    await page.locator('#btnPushAll').click();
    await page.getByRole('button', { name: '開始逐條推送' }).click();
    await page.getByText('批次推送結果', { exact: true }).waitFor();
    assert.deepEqual(pushRequests, [jobUrl]);

    const design = await context.newPage();
    templates=undefined;
    watchErrors(design);
    await design.goto('https://ged-qa.test/design?uat=unset');
    await go(design, 'situat');
    await guide(design).getByRole('button', { name: '前往設定' }).click();
    await design.locator('#jBase').fill(base);
    await design.locator('#btnProbeLast').click();
    await go(design, 'situat');
    assert.ok((await link(design).getAttribute('href')).startsWith(base));
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), missingBaseGuide: true, rows: rows.length, enabledLinks: rows.filter(row => row.href).length,
      link: true, copy: true, previousBuild: true, sitVersion: true, pushPreview: true, mockBatchTarget: true,
      failurePreserves: true, reload: true, design: true };
  } finally {
    await context.close();
  }
};
