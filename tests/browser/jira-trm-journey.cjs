const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { tsImport } = require('tsx/esm/api');

module.exports = async function jiraTrmJourney(browser, root) {
  const context = await browser.newContext({viewport:{width:1440,height:1160},locale:'zh-TW',serviceWorkers:'block'});
  const calls = [], errors = [];
  const history = await tsImport('../../src/server/versionHistory.ts', __filename);
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(),'ged-browser-trm-'));
  const file = 'TRM-composer-QA.gedrel';
  let failLinks = true;
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin,'https://ged-qa.test');
      if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
      if (url.pathname === '/api/session') return route.fulfill({json:{csrf:'fixture',jiraTokenSet:true,jiraDeployment:true}});
      if (url.pathname === '/api/templates') return route.fulfill({json:route.request().postDataJSON()});
      if (url.pathname === '/api/history') return route.fulfill({json:history.listHistory(fixture)});
      if (url.pathname === '/api/save') {
        const {name,doc}=route.request().postDataJSON();
        assert.equal(name,file);
        return route.fulfill({json:history.saveHistory(fixture,name,doc)});
      }
      if (url.pathname === '/api/open') return route.fulfill({json:history.openHistory(fixture,route.request().postDataJSON().name)});
      if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
      if (url.pathname.startsWith('/api/jira/deployment/')) {
        const action=url.pathname.split('/').pop(), payload=route.request().postDataJSON();
        assert.equal(route.request().headers()['x-csrf'],'fixture');
        calls.push({action,payload});
        if(action==='create') {
          const key='TRM-'+(90000+calls.filter(c=>c.action==='create').length);
          return route.fulfill({json:{key,url:'https://jira.tc-gaming.co/jira/browse/'+key,sources:payload.sources}});
        }
        if(action==='links' && failLinks){failLinks=false;return route.fulfill({status:502,json:{error:'關聯連線中斷'}});}
        return route.fulfill({json:{key:payload.key}});
      }
      return route.fulfill({status:404,body:''});
    });
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await page.locator('#jiraSrc').fill('https://jira.tc-gaming.co/jira/browse/TRM-1234?x=1');
    await page.evaluate(()=>{
      rt=[{a:'DEV Test',b:'12',c:'N/A',d:'SIT Test',e:'14'}];
      su=[{alias:'Test',sit:'SIT Test',uat:'UAT Test',wl:true,incl:true,uatNo:'15',rollbackNo:'11',p:null,scriptEnvs:{}}];
      envs=['Farm1','Farm2'].map(f=>({name:'CN '+f,url:'https://example.test/',wlL:'Release WL',vnL:'',wlS:'Release WL',vnS:'',rows:[
        {incl:true,bind:0,group:f+'.LGS',prod:'PROD Job '+f,wl:'machine',vn:'',remark:'',upload:'',sort:1,manual:'',noRb:false}
      ]}));
      OUT_ENVS.forEach((f,i)=>outSel[f]={on:f==='Farm1'||f==='Farm2',sort:i});
    });
    await page.locator('[data-nav="output"]').click();
    const tab=page.locator('[data-otab="trm"]');
    await tab.click();
    const first=page.locator('[data-ticket="0"]'), second=page.locator('[data-ticket="1"]');
    const palette=page.locator('#trmPalette');
    const suffix=page.getByRole('textbox',{name:'共用標題後綴名稱',exact:true});
    const firstTitle=first.getByRole('textbox',{name:'標題',exact:true});
    const slot=card=>card.locator('.trm-title-slot');
    const source=n=>page.getByRole('textbox',{name:'問題連結 '+n,exact:true});
    assert.equal(await source(1).inputValue(),'TRM-1234');
    await page.locator('#trmAddSource').click();
    await source(2).fill('https://jira.tc-gaming.co/jira/browse/trm-5678');
    await source(2).press('Tab');
    assert.equal(await source(2).inputValue(),'TRM-5678');
    await page.locator('#trmAddSource').click();
    await source(3).fill('trm-1234');
    await suffix.fill('12 月例行上版');
    await palette.locator('[data-chip="Farm2"]').dragTo(first.locator('[data-drop]'));
    await palette.locator('[data-chip="Farm1"]').click();
    await first.locator('[data-chip="Farm1"]').dragTo(first.locator('[data-chip="Farm2"]'));
    assert.equal(await slot(first).innerText(),'12 月例行上版');
    await suffix.fill('');
    assert.equal(await firstTitle.inputValue(),'PROD Farm1 > Farm2 Deployment - ');
    assert.equal(await slot(first).innerText(),'（共用標題後綴名稱）');
    await suffix.fill('12 月例行上版');
    const preview = page.locator('[data-otab="preview"]');
    const farmRow = name => page.locator('#outEnvs [data-farm="'+name+'"]');
    async function comparePickerOrder(){
      const expected = await page.locator('#outEnvs [data-farm]').evaluateAll(rows =>
        rows.filter(row=>row.querySelector('[type=checkbox]').checked).map(row=>row.dataset.farm));
      await tab.click();
      assert.deepEqual(await palette.locator('[data-chip]').evaluateAll(chips=>chips.map(c=>c.dataset.chip)),expected);
      assert.deepEqual(await first.locator('[data-drop] [data-chip]').evaluateAll(chips=>chips.map(c=>c.dataset.chip)),['Farm1','Farm2']);
    }
    await preview.click();
    await farmRow('Farm2').getByRole('spinbutton').fill('-5');
    await farmRow('Farm2').getByRole('spinbutton').press('Tab');
    await farmRow('B2B').getByRole('checkbox').check();
    await comparePickerOrder();
    await preview.click();
    await farmRow('B2B').dragTo(farmRow('Farm2'));
    await comparePickerOrder();
    await preview.click();
    await farmRow('B2B').getByRole('checkbox').uncheck();
    await comparePickerOrder();
    await first.locator('[data-field="time"]').fill('2026-12-15T22:00');
    await page.locator('#trmAdd').click();
    await second.locator('[data-field="type"]').selectOption('SIT');
    await palette.locator('[data-chip="Farm2"]').dragTo(second.locator('[data-drop]'));
    await second.locator('[data-field="title"]').fill('SIT 測試工單');
    await second.locator('[data-field="time"]').fill('2026-12-15T23:00');
    await page.getByRole('tab',{name:'模板與審批訊息'}).click();
    const schedule = '1. 2026/12/15 下午 10:00 ： Farm1 > Farm2\n2. 2026/12/15 下午 11:00 ： Farm2';
    const previewText = page.locator('#tplPre');
    assert.equal((await previewText.textContent()).split(schedule).length-1,2);
    await tab.click();
    assert.equal(await slot(second).innerText(),'12 月例行上版');
    await suffix.fill('12 月例行上版 B');
    assert.equal(await slot(first).innerText(),'12 月例行上版 B');
    assert.equal(await slot(second).innerText(),'12 月例行上版 B');
    await source(3).fill('bad-link');
    await first.locator('[data-submit]').click();
    assert.equal(calls.length,0);
    await source(3).fill('TRM-1234');
    await page.locator('[name="trm-mode"][value="W"]').check();
    const wiki=await page.evaluate(()=>['Farm1','Farm2'].map(f=>genEnv(f,'W')).join('\n'));
    assert.equal(await first.locator('pre').textContent(),wiki);
    await first.locator('[data-submit]').click();
    await first.getByRole('button',{name:'更新Jira內容'}).waitFor();
    await page.waitForFunction(()=>document.querySelector('[data-ticket="0"] [role=status]').textContent.includes('關聯連線中斷'));
    assert.equal(calls[0].action,'create');
    assert.deepEqual(calls[0].payload.sources,['TRM-1234','TRM-5678']);
    assert.equal(calls[0].payload.description,wiki);
    assert.equal(calls[0].payload.type,'PRD');
    assert.equal(calls[0].payload.title,'PROD Farm1 > Farm2 Deployment - 12 月例行上版 B');
    assert.equal(await first.locator('[data-issue]').getAttribute('href'),'https://jira.tc-gaming.co/jira/browse/TRM-90001');
    const firstLink = await first.locator('[data-issue]').getAttribute('href');
    assert.ok((await previewText.textContent()).includes(firstLink));
    await page.locator('[data-act="save"]').click();
    await page.locator('#saveName').fill(file);
    await page.locator('#historySave').click();
    await page.locator('#scrim').waitFor({state:'hidden'});
    assert.equal(history.openHistory(fixture,file).doc.trmComposer.tickets[0].key,'TRM-90001');
    assert.equal(history.openHistory(fixture,file).doc.trmComposer.titleSuffix,'12 月例行上版 B');
    await page.locator('[data-act="open"]').click();
    await page.locator('#historySelect').fill('TRM-composer');
    await page.locator('#historyOptions [role="option"]').filter({hasText:file}).click();
    await page.locator('#historyOpen').click();
    await page.locator('#scrim').waitFor({state:'hidden'});
    assert.equal(await suffix.inputValue(),'12 月例行上版 B');
    assert.equal(await slot(second).innerText(),'12 月例行上版 B');
    await suffix.fill('第二批 & 修正');
    assert.equal(await firstTitle.inputValue(),calls[0].payload.title);
    assert.equal(await slot(second).innerText(),'第二批 & 修正');
    await first.locator('[data-submit]').click();
    await page.waitForFunction(()=>document.querySelector('[data-ticket="0"] [role=status]').textContent.includes('已更新內容'));
    assert.deepEqual(calls.slice(2).map(c=>c.action),['update','links']);
    assert.deepEqual(calls[2].payload,{key:'TRM-90001',description:wiki});
    await first.locator('[data-submit]').click();
    await page.waitForFunction(()=>document.querySelector('[data-ticket="0"] [role=status]').textContent.includes('已更新內容'));
    assert.deepEqual(calls.slice(4).map(c=>c.action),['update']);
    await second.locator('[data-submit]').click();
    await page.waitForFunction(()=>document.querySelector('[data-ticket="1"] [role=status]').textContent.includes('已建立'));
    const creations=calls.filter(c=>c.action==='create');
    assert.equal(creations.length,2);
    assert.equal(creations[1].payload.type,'SIT');
    assert.deepEqual(creations[1].payload.sources,creations[0].payload.sources);
    assert.equal(creations[1].payload.title,'SIT 測試工單 第二批 & 修正');
    assert.notEqual(creations[0].payload.id,creations[1].payload.id);
    const secondLink = await second.locator('[data-issue]').getAttribute('href');
    const approvalPreview = await previewText.textContent();
    assert.equal(approvalPreview.split(firstLink+'\n'+secondLink).length-1,2);
    assert.equal(approvalPreview.split(schedule).length-1,2);
    assert.doesNotMatch(approvalPreview,/TRM-1234|TRM-5678/);
    await page.getByRole('button',{name:'移除問題連結 3'}).click();
    await page.evaluate(()=>document.querySelector('main').scrollTo(0,0));
    await page.screenshot({path:path.join(root,'docs/ai-team/qa/screenshots/jira-trm-shared-title-product.png'),animations:'disabled'});
    assert.deepEqual(errors,[]);
  } finally {
    await context.close();
    const directory = path.join(fixture,'version history');
    fs.rmSync(path.join(directory,file),{force:true});
    if(fs.existsSync(directory)) fs.rmdirSync(directory);
    fs.rmdirSync(fixture);
  }
};
