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
    const tcg = page.getByRole('textbox', {name:'更新內容 TCG 單',exact:true});
    assert.equal(await page.getByRole('textbox', {name:'TRM 單號',exact:true}).count(), 0);
    await tcg.fill('TCG-101\nTCG-102');
    const initial = await page.evaluate(() => snapshot());
    initial.trmTickets = 'TRM-888';
    const createdKeys = ['TRM-209', 'TRM-201'];
    const links = createdKeys.map(key=>'https://jira.tc-gaming.co/jira/browse/'+key).join('\n');
    initial.trmComposer = { mode:'V', sources:['TRM-555'], tickets:[
      {key:createdKeys[0], time:'2026-12-10T19:51', farms:['Farm1','FarmH1']},
      {key:'', time:'', farms:['Farm3']},
      {key:'', time:'2026-12-10T00:05', farms:['B2B','Farm2']},
      {key:'', time:'2026-12-10T08:00', farms:[]},
      {key:createdKeys[1], time:'2026-12-11T12:00', farms:['FarmH1','Farm1']}
    ].map((ticket,i)=>({
      id:'993ea359-d83d-4851-afec-c75d248b2fa'+i, type:'PRD', title:null, pendingLinks:[], ...ticket
    })) };
    await page.evaluate(doc=>applyDoc(doc), initial);
    const schedule = [
      '1. 2026/12/10 下午 07:51 ： Farm1 > FarmH1',
      '2. 2026/12/10 上午 12:05 ： Farm1(B2B) > Farm2',
      '3. 2026/12/11 下午 12:00 ： FarmH1 > Farm1'
    ].join('\n');
    const expected = [
      'Hi @Waili  please approve this ticket thanks.', links, '',
      '更新內容：', 'TCG-101', 'TCG-102', '', '預計佈署時間 & 順序：Now', schedule, '',
      '風險：', '原因：', '', '1. 不停機開發待命，有問題退版'
    ].join('\n');
    const dev = [
      'Hi 開發 ，', '麻煩協助確認以下機器腳本與服務是否皆正確，謝謝', links, '',
      '佈署時間順序：', schedule
    ].join('\n');
    const mark = [
      'HI GED', '', links, '', '', '', '更新內容：', '', 'TCG-101', 'TCG-102', '', '', '', '佈署時間順序：', schedule
    ].join('\n');
    const preview = [expected, dev, mark].join('\n\n———\n\n');
    const markField = page.getByRole('textbox',{name:'通知 Mark Su 上板計畫(在Lark)',exact:true});
    assert.equal(await page.locator('#tplPre').textContent(), preview);
    for (const [id, message] of [['tplApprove',expected], ['tplDev',dev], ['tplMarkSu',mark]]) {
      await page.locator('[data-copytpl="' + id + '"]').click();
      assert.equal(await page.evaluate(() => window.copiedMessage), message);
    }
    const doc = await page.evaluate(() => snapshot());
    const customMark = '自訂計畫 {TRM單號}';
    await markField.fill(customMark);
    assert.ok((await page.locator('#tplPre').textContent()).endsWith('自訂計畫 '+links));
    await page.locator('[data-copytpl="tplMarkSu"]').click();
    assert.equal(await page.evaluate(()=>window.copiedMessage),'自訂計畫 '+links);
    const savedMark = await page.evaluate(()=>snapshot());
    assert.equal(savedMark.tplMarkSu,customMark);
    await page.evaluate(doc=>applyDoc({...doc,tplMarkSu:''}),doc);
    assert.equal(await markField.inputValue(),'');
    await page.evaluate(doc=>applyDoc(doc),savedMark);
    assert.equal(await markField.inputValue(),customMark);
    await page.evaluate(doc=>applyDoc({...doc,tplMarkSu:undefined}),doc);
    assert.equal(await markField.inputValue(),doc.tplMarkSu);
    const tg=page.getByRole('tabpanel',{name:'步驟 5，生產上板通知訊息模板(TG)'});
    await page.getByRole('tab',{name:'步驟 5，生產上板通知訊息模板(TG)'}).click();
    const notices=[
      ['Farm1',createdKeys[0]],['FarmH1',createdKeys[0]],['Farm3'],['Farm1(B2B)'],['Farm2'],
      ['FarmH1',createdKeys[1]],['Farm1',createdKeys[1]]
    ].map(([farm,key])=>'HI CS\n【'+farm+'】   GED 開始上版'+(key?'\nhttps://jira.tc-gaming.co/jira/browse/'+key:''));
    assert.deepEqual(await tg.locator('pre').allTextContents(),notices);
    assert.equal(await tg.getByRole('button').count(),notices.length);
    for(const [i,message] of notices.entries()){
      await tg.getByRole('button').nth(i).press('Enter');
      assert.equal(await page.evaluate(()=>window.copiedMessage),message);
    }
    const defaultTemplate = doc.tplApprove;
    const defaultDevTemplate = doc.tplDev;
    await page.evaluate(doc=>applyDoc({...doc,trmComposer:undefined}), doc);
    assert.equal(await tg.getByRole('button').count(),0);
    assert.ok(await tg.getByText(/請先在.*將 Farm 加入工單/).isVisible());
    assert.ok((await page.locator('#tplPre').textContent()).includes('預計佈署時間 & 順序：Now\n（無）\n'));
    assert.doesNotMatch(await page.locator('#tplPre').textContent(), /TRM-|unrelated Jira source|\{TRM單號\}/);
    await page.evaluate(() => applyDoc(snapshot()));
    assert.doesNotMatch(await page.locator('#tplPre').textContent(), /TRM-|unrelated Jira source/);
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.deepEqual(await tg.locator('pre').allTextContents(),notices);
    await page.locator('[data-otab="templates"]').click();
    assert.equal(await tcg.inputValue(), 'TCG-101\nTCG-102');
    assert.equal(await page.locator('#tplPre').textContent(), preview);
    const previous = defaultTemplate.replace('預計佈署時間 & 順序：Now', '預計佈署時間：Now\n佈署順序：');
    const doubleColon = previous.replace('風險：', '風險:：');
    for (const saved of [previous, doubleColon].flatMap(text => [text, text.replace(/\n/g, '\r\n')])) {
      await page.evaluate(doc => applyDoc(doc), {...doc, tplApprove:saved});
      assert.equal(await page.evaluate(() => snapshot().tplApprove), defaultTemplate);
      assert.equal(await page.locator('#tplPre').textContent(), preview);
      await page.locator('[data-copytpl="tplApprove"]').click();
      assert.equal(await page.evaluate(() => window.copiedMessage), expected);
    }
    for (const template of [previous, doubleColon]) {
      const custom = template.replace('原因：', '原因：自訂內容');
      await page.evaluate(doc => applyDoc(doc), {...doc, tplApprove:custom});
      assert.equal(await page.locator('#tplApprove').inputValue(), custom);
    }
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
    doc.tplMarkSu = '通知 {TRM單號}';
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await tcg.inputValue(), '');
    assert.equal(await page.locator('#tplPre').textContent(), ['自訂：'+links, '請確認 '+links, '通知 '+links].join('\n\n———\n\n'));
    assert.equal(await page.locator('#tplApprove').inputValue(), doc.tplApprove);
    assert.equal(await page.locator('#tplDev').inputValue(), doc.tplDev);
    doc.tplApprove = 'Hi @approver please approve this ticket thanks.\n\n更新內容：{TRM單號}\n佈署順序：{環境順序}';
    await page.evaluate(doc => applyDoc(doc), doc);
    assert.equal(await page.locator('#tplApprove').inputValue(), defaultTemplate);
  } finally { await context.close(); }
};
