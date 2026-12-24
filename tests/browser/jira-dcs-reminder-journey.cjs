const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function jiraDcsReminderJourney(browser, root) {
  const context = await browser.newContext({serviceWorkers:'block'});
  const alerts = [], errors = [], calls = [];
  const reminder = '要與 Sara 通知  DCS要上版本';
  let failure = '';
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      const json = (json,status=200) => route.fulfill({json,status});
      if (url.origin === 'https://ged-qa.test') {
        if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (url.pathname === '/api/session') return json({csrf:'fixture',jiraTokenSet:true,jiraDeployment:true,
          jiraDeploymentUpdateFields:true,jiraDeploymentSourceCheck:true});
        if (url.pathname === '/api/templates') return json({ok:true});
        if (url.pathname.startsWith('/api/jira/deployment/')) {
          const action = url.pathname.split('/').pop();
          const {sources,key} = route.request().postDataJSON();
          calls.push(action);
          if (failure === action) return json({error:'模擬失敗'},502);
          if (action === 'create') return json({key:failure==='key'?'invalid':'TRM-90001',sources});
          if (action === 'links' || action === 'update') return json({key});
        }
      }
      errors.push(url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('dialog',async dialog=>{
      alerts.push([dialog.type(),dialog.message()]);
      await dialog.accept();
    });
    const card = page.locator('[data-ticket="0"]');
    const note = '需通知Sara要更新DCS';
    const dcsNote = ticket => ticket.locator('header').getByText(note, {exact:true});
    async function prepare(farms) {
      await page.goto('https://ged-qa.test/');
      await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
      await page.locator('#jiraSrc').fill('TRM-1234');
      await page.evaluate(()=>{
        rt=[{a:'DEV Test',b:'12',c:'N/A',d:'SIT Test',e:'14'}];
        su=[{alias:'Test',sit:'SIT Test',uat:'UAT Test',wl:true,incl:true,uatNo:'15',rollbackNo:'11',scriptEnvs:{}}];
        envs=['Farm1','DCS','DCS PCSO'].map(f=>({name:f,url:'https://example.test/',wlL:'Release WL',vnL:'',wlS:'',vnS:'',
          rows:[{incl:true,bind:0,group:f+'.LGS',prod:'PROD '+f,wl:'machine',vn:'',sort:1}]}));
        OUT_ENVS.forEach((f,i)=>outSel[f]={on:envs.some(env=>env.name===f),sort:i});
      });
      await page.locator('[data-nav="output"]').click();
      await page.locator('[data-otab="trm"]').click();
      for (const farm of farms) await page.locator('#trmPalette [data-chip="'+farm+'"]').click();
      await card.locator('[data-field="title"]').fill('DCS in title alone should not trigger a reminder');
      alerts.length = calls.length = 0;
    }
    async function submit(error='') {
      failure = error;
      await card.locator('[data-submit]').click();
      await card.locator('[data-submit]:enabled').waitFor();
      return card.locator('[role="status"]').innerText();
    }
    await prepare(['Farm1']);
    assert.equal(await dcsNote(card).count(),0);
    assert.match(await submit(),/已建立/);
    assert.deepEqual(alerts,[]);
    await prepare(['DCS']);
    assert.equal(await card.locator('header h3 + .trm-dcs-reminder').innerText(),note);
    assert.equal(await dcsNote(card).evaluate(el=>getComputedStyle(el).color),'rgb(185, 28, 28)');
    assert.ok(!(await card.locator('pre').textContent()).includes(note));
    await page.locator('[data-nav="releasetrm"]').click();
    await page.locator('#jiraSrc').fill('');
    await page.locator('[data-nav="output"]').click();
    await page.locator('[data-otab="trm"]').click();
    await card.locator('[data-submit]').click();
    await page.getByRole('dialog',{name:'尚未填寫來源 Jira'}).getByRole('button',{name:'取消'}).click();
    assert.deepEqual(calls,[]);
    assert.deepEqual(alerts,[]);
    await prepare(['DCS']);
    assert.match(await submit('create'),/模擬失敗/);
    assert.match(await submit('key'),/未取得有效/);
    assert.deepEqual(alerts,[]);
    assert.match(await submit(),/已建立/);
    assert.deepEqual(alerts,[['alert',reminder]]);
    assert.match(await submit(),/已更新內容/);
    assert.ok(await dcsNote(card).isVisible());
    assert.equal(alerts.length,1);
    assert.deepEqual(calls,['create','create','create','links','update','links']);
    await prepare(['DCS PCSO']);
    assert.ok(await dcsNote(card).isVisible());
    assert.match(await submit('links'),/待完成的問題連結/);
    assert.deepEqual(alerts,[['alert',reminder]]);
    assert.match(await submit(),/已更新內容/);
    assert.equal(alerts.length,1);
    await prepare(['Farm1','DCS','DCS PCSO']);
    assert.equal(await dcsNote(card).count(),1);
    assert.ok(await card.locator('.trm-qa-reminder').isVisible());
    assert.match(await submit(),/已建立/);
    assert.deepEqual(alerts,[['alert',reminder]]);
    await page.locator('#trmAdd').click();
    const second = page.locator('[data-ticket="1"]');
    assert.equal(await dcsNote(second).count(),0);
    await card.locator('[data-drop]').evaluate(el=>el.scrollIntoView({block:'start'}));
    await card.locator('[data-chip="DCS"]').dragTo(second.locator('[data-drop]'));
    assert.ok(await dcsNote(card).isVisible());
    assert.ok(await dcsNote(second).isVisible());
    await card.locator('[data-chip="DCS PCSO"]').click();
    await page.getByRole('button',{name:'移除標籤',exact:true}).click();
    assert.equal(await dcsNote(card).count(),0);
    assert.ok(await card.locator('.trm-qa-reminder').isVisible());
    await second.locator('[data-clear-farms]').click();
    assert.equal(await dcsNote(second).count(),0);
    assert.deepEqual(alerts,[['alert',reminder]]);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
