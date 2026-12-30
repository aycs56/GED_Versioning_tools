const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function manualRollbackJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], requests = [], replies = [], held = [], pushes = [];
  const fixture = {
    rt: ['Alpha', 'Beta'].map(name => ({ a: 'DEV ' + name, b: '11', c: 'N/A', d: 'SIT ' + name, e: '12' })),
    su: ['Alpha', 'Beta'].map(name => ({ alias: name, sit: 'SIT ' + name, uat: 'UAT ' + name, wl: false, incl: true, uatNo: '', p: null, scriptEnvs: {} })),
    envs: [{ name: 'DCS', url: 'https://jenkins.example.test/', wlL: '', vnL: '', wlS: '', vnS: '', rows:
      [false, true].map((noRb, i) => ({ bind: 0, group: 'DCS', prod: 'Service' + i, wl: '', vn: '', remark: '', upload: '', sort: i, manual: '', noRb }))
    }], outSel: { DCS: { on: true, sort: 1 } }
  };
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = data => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', jenkinsBase: 'https://jenkins.example.test/job/', live: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/push') {
      pushes.push(route.request().postDataJSON());
      return json({ ok: true, newBuild: 401, rollback: 400, msg: 'QA memory push accepted' });
    }
    if (url.pathname === '/api/last-build') {
      requests.push(route.request().postDataJSON());
      const reply = replies.shift();
      assert.ok(reply, 'unexpected extra lookup');
      if (reply.hold) {
        await new Promise(resolve => held.push(() => { json(reply.data).then(resolve); }));
        return;
      }
      return json(reply.data);
    }
    errors.push(url.pathname); return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const g = i => page.locator(`#suGrid tr[data-i="${i}"] input[data-f="uatNo"]`);
  const h = i => page.locator(`#suGrid tr[data-i="${i}"] td`).nth(10);
  const waitH = async (i, value) => page.waitForFunction(({ i, value }) => document.querySelector(`#suGrid tr[data-i="${i}"]`).children[10].textContent.trim() === value, { i, value }, { timeout: 2500 });
  const reply = (number, previousNumber) => replies.push({ data: { ok: true, number, previousNumber } });
  try {
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
    await require('./jenkins-fixture.cjs')(page);
    await page.evaluate(doc => applyDoc({ ...doc, outSel: { ...outSel, ...doc.outSel } }), fixture);
    await page.locator('[data-nav="situat"]').click();
    reply(302, 298);
    await g(0).fill('123');
    assert.equal(requests.length, 0, 'no request per keystroke');
    await g(0).press('Tab');
    await waitH(0, '298');
    assert.equal(await g(0).inputValue(), '123', 'keep the manually entered G value');
    assert.match(await page.locator('#suGrid tr[data-i="0"]').innerText(), /已填 UAT No/);
    assert.equal(await page.evaluate(() => su[0].p), null, 'reading is not a push');
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0], { url: 'https://jenkins.example.test/job/UAT%20Alpha', previous:true, credential:{user:'qa-fixture',token:'fixture-only'} });
    await page.screenshot({ path: path.join(root, 'docs/ai-team/qa/screenshots/manual-rollback-product.png'), animations: 'disabled' });
    reply(87, 83);
    await g(1).fill('55'); await g(1).press('Enter'); await waitH(1, '83');
    await g(1).press('Tab');
    assert.equal(requests.length, 2, 'Enter followed by blur must not duplicate a successful lookup');
    assert.equal(await h(0).textContent(), '298');
    await page.locator('[data-nav="env"]').click();
    assert.equal(await page.locator('#envGrid tbody tr').first().locator('td.ro.mono').nth(1).textContent(), '298');
    assert.equal(await page.locator('#envGrid tbody tr').nth(1).locator('td.ro.mono').nth(1).textContent(), 'X');
    assert.match(await page.evaluate(() => genEnv('DCS', 'V')), /\| Service0\| Y\| 12\| 298\| 123\|/);
    const doc = await page.evaluate(() => JSON.parse(JSON.stringify(snapshot())));
    await page.evaluate(doc => applyDoc(doc), doc);
    await page.locator('[data-nav="situat"]').click();
    assert.equal(await h(0).textContent(), '298', 'manual rollback survives reopening');
    replies.push({ data: { ok: false, msg: '沒有可用的上一筆建置號' } });
    await g(0).fill('124'); await g(0).press('Enter'); await waitH(0, '讀取失敗');
    assert.equal(await page.evaluate(() => su[0].rollbackNo), undefined);
    reply(304, 302); await g(0).press('Enter'); await waitH(0, '302');
    replies.push({ hold: true, data: { ok: true, number: 305, previousNumber: 304 } });
    await g(0).fill('125'); await g(0).press('Enter'); await waitH(0, '讀取中…');
    reply(310, 309); await g(0).fill('126'); await g(0).press('Enter'); await waitH(0, '309');
    await held.shift()();
    await page.waitForLoadState('networkidle');
    assert.equal(await h(0).textContent(), '309', 'stale replies cannot overwrite a newer edit');
    replies.push({ hold: true, data: { ok: true, number: 311, previousNumber: 310 } });
    const pending = page.waitForRequest(req=>new URL(req.url()).pathname==='/api/last-build');
    await g(0).fill('127'); await g(0).press('Enter'); await waitH(0, '讀取中…');
    await pending;
    await g(0).fill(''); await g(0).press('Tab');
    await held.shift()(); await page.waitForLoadState('networkidle');
    assert.equal(await h(0).textContent(), '—');
    assert.equal(await g(0).inputValue(), '');
    assert.equal(await h(1).textContent(), '83');
    assert.equal(pushes.length, 0, 'manual entry never triggers a build');
    // The existing confirmed push still records the pre-trigger latest build.
    reply(400, 399);
    await page.locator('#suGrid [data-push="0"]').click();
    await page.locator('#confirmPush').click();
    await waitH(0, '400');
    assert.equal(await g(0).inputValue(), '401');
    assert.equal(await page.evaluate(() => su[0].rollbackNo), undefined);
    assert.match(await page.locator('#suGrid tr[data-i="0"]').innerText(), /已推送/);
    assert.equal(pushes.length, 1);

    const design = await context.newPage();
    design.on('pageerror', error => errors.push(error.message));
    await design.goto('https://ged-qa.test/design');
    await design.evaluate(doc => {
      rt = doc.rt; su = doc.su; envs = doc.envs; envIdx = 0;
      Object.assign(outSel, doc.outSel);
      last['UAT Alpha'] = { n: 302, previous: 298, r: 'SUCCESS' };
      document.querySelector('#credState').className = 'badge b-ok';
      renderRt(); renderSu(); renderEnv(); renderOut();
    }, fixture);
    await design.locator('[data-nav="situat"]').click();
    await design.locator('#suGrid tr[data-i="0"] input[data-f="uatNo"]').fill('123');
    await design.locator('#suGrid tr[data-i="0"] input[data-f="uatNo"]').press('Tab');
    assert.equal(await design.locator('#suGrid tr[data-i="0"] [data-rollback]').textContent(), '298');
    await design.screenshot({ path: path.join(root, 'docs/ai-team/qa/screenshots/manual-rollback-design.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), lookups: requests.length, noManualPush: true, mockedPushRegression: true, persistence: true, independentRows: true, staleReplyAndClear: true, design: true };
  } finally { await context.close(); }
};
