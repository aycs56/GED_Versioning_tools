const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function approvalMessageJourney(browser, root) {
  const context = await browser.newContext({ viewport:{width:1440, height:1000}, serviceWorkers:'block' });
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value:{writeText:async text => { window.copiedMessage = text; }}
    }));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.host, 'ged-qa.test');
      if (url.pathname === '/') return route.fulfill({path:path.join(root, 'app/index.html')});
      if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root, 'app/assets/ged-mark.svg')});
      if (url.pathname === '/api/session') return route.fulfill({json:{csrf:'fixture'}});
      if (url.pathname === '/api/templates') return route.fulfill({json:route.request().postDataJSON()});
      throw Error(url.pathname);
    });
    const page = await context.newPage();
    await page.goto('http://ged-qa.test/');
    await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await page.locator('#jiraSrc').fill('unrelated Jira source');
    await page.evaluate(() => {
      const binding = su[envs[0].rows[0].bind];
      rt = [{a:'DEV',b:'1',c:'N/A',d:binding.sit,e:'2'}];
      outSel.Farm1.on = true;
      for (const name of OUT_ENVS) if (name !== 'Farm1') outSel[name].on = false;
    });
    await page.locator('[data-nav="output"]').click();
    await page.locator('[data-otab="templates"]').click();
    const tcg = page.getByRole('textbox', {name:'TCG 單號',exact:true});
    const trm = page.getByRole('textbox', {name:'TRM 單號',exact:true});
    await tcg.fill('TCG-101\nTCG-102');
    await trm.fill('TRM-201');
    const expected = [
      'Hi @Waili  please approve this ticket thanks.', 'TRM-201', '',
      '更新內容：', 'TCG-101', 'TCG-102', '', '預計佈署時間：Now', '佈署順序：', 'Farm1', '',
      '風險:：', '原因：', '', '1. 不停機開發待命，有問題退版'
    ].join('\n');
    const dev = [
      'Hi 開發 ，', '麻煩協助確認以下機器腳本與服務是否皆正確，謝謝', 'TRM-201', '',
      '佈署時間順序：', 'Farm1'
    ].join('\n');
    assert.equal(await page.locator('#tplPre').textContent(), expected + '\n\n———\n\n' + dev);
    for (const [id, message] of [['tplApprove',expected], ['tplDev',dev]]) {
      await page.locator('[data-copytpl="' + id + '"]').click();
      assert.equal(await page.evaluate(() => window.copiedMessage), message);
    }
    const doc = await page.evaluate(() => snapshot());
    const defaultTemplate = doc.tplApprove;
    const defaultDevTemplate = doc.tplDev;
    await trm.fill('');
    assert.doesNotMatch(await page.locator('#tplPre').textContent(), /TRM-201|unrelated Jira source/);
    await page.evaluate(() => applyDoc(snapshot()));
    assert.equal(await trm.inputValue(), '');
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await tcg.inputValue(), 'TCG-101\nTCG-102');
    assert.equal(await trm.inputValue(), 'TRM-201');
    doc.tplApprove = [
      'Hi @Waili  please approve this ticket thanks.', '{TRM單號}', '',
      '更新內容：', '{TCG單號}', '', '預計佈署時間：Now', '佈署順序：', '{環境順序}', '',
      '風險: ', '原因:'
    ].join('\r\n');
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await page.locator('#tplApprove').inputValue(), defaultTemplate);
    doc.tplApprove = 'Hi @Waili  approver please approve this ticket thanks.\r\n{TRM單號}\r\n\r\n更新內容：{TCG單號}\r\n佈署順序：{環境順序}';
    doc.tplDev = 'Hi @dev 請檢查 {TRM單號} 的內容。\r\n佈署順序：{環境順序}';
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await page.locator('#tplApprove').inputValue(), defaultTemplate);
    assert.equal(await page.locator('#tplDev').inputValue(), defaultDevTemplate);
    delete doc.tcgTickets; delete doc.trmTickets;
    doc.tplApprove = '自訂：{TRM單號}';
    doc.tplDev = '請確認 {TRM單號}';
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await tcg.inputValue(), '');
    assert.equal(await trm.inputValue(), doc.jiraSrc);
    assert.equal(await page.locator('#tplApprove').inputValue(), doc.tplApprove);
    assert.equal(await page.locator('#tplDev').inputValue(), doc.tplDev);
    doc.tplApprove = 'Hi @approver please approve this ticket thanks.\n\n更新內容：{TRM單號}\n佈署順序：{環境順序}';
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await page.locator('#tplApprove').inputValue(), defaultTemplate);
  } finally { await context.close(); }
};
