const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function jiraProgressJourney(browser, root, evidenceDirectory) {
  const context = await browser.newContext({viewport:{width:1440,height:970},locale:'zh-TW',serviceWorkers:'block'});
  const errors = [], requests = [], started = new Set(['TRM-90003']);
  let createFailed = true, denied = true, hold, release;
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      const json = (json,status=200) => route.fulfill({json,status});
      if (url.origin === 'https://ged-qa.test') {
        if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (url.pathname === '/api/session') return json({csrf:'fixture',jiraTokenSet:true,jiraDeployment:true,
          jiraDeploymentProgress:true,jiraDeploymentUpdateFields:true,jiraDeploymentSourceCheck:true});
        if (url.pathname === '/api/templates') return json({ok:true});
        if (url.pathname === '/api/jira/deployment/create') {
          if (createFailed) return json({error:'建單失敗'},502);
          return json({key:'TRM-90001',sources:['TRM-1234']});
        }
        if (url.pathname === '/api/jira/deployment/links') return json({error:'連結待補'},502);
        if (url.pathname === '/api/jira/deployment/progress') {
          const req = route.request(), payload = req.postDataJSON();
          requests.push([req.method(),req.headers()['x-csrf'],payload]);
          if (hold) await hold;
          if (denied && payload.key === 'TRM-90002') return json({error:'目前無法直接轉為 In Progress。'},409);
          const changed = !started.has(payload.key);
          started.add(payload.key);
          return json({key:payload.key,changed});
        }
      }
      errors.push(url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await page.locator('#jiraSrc').fill('TRM-1234');
    await page.evaluate(()=>{
      rt=[{a:'DEV Test',b:'12',c:'N/A',d:'SIT Test',e:'14'}];
      su=[{alias:'Test',sit:'SIT Test',uat:'UAT Test',incl:true,uatNo:'15',scriptEnvs:{}}];
      envs=[{name:'Farm1',url:'https://example.test/',rows:[{incl:true,bind:0,group:'Farm1.LGS',prod:'PROD Farm1',sort:1}]}];
      OUT_ENVS.forEach((f,i)=>outSel[f]={on:f==='Farm1'||f==='Farm2',sort:i});
    });
    await page.locator('[data-nav="output"]').click();
    await page.locator('[data-otab="trm"]').click();
    const button = page.getByRole('button',{name:'全部推到In Progress',exact:true});
    const status = page.locator('#trmProgressStatus');
    const submit = page.locator('[data-ticket="0"] [data-submit]');
    const snapshot = () => page.evaluate(()=>trmComposer.snapshot());
    const restore = state => page.evaluate(value=>{trmComposer.restore(value);trmComposer.render();},state);
    const confirm = async () => { await button.click(); await page.locator('#trmProgressConfirm').click(); };
    const waitDone = () => page.locator('#trmProgress:enabled').waitFor();

    assert.ok(await button.isDisabled());
    assert.equal(await button.evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(229, 229, 229)');
    await page.locator('#trmPalette [data-chip="Farm1"]').click();
    await page.locator('#trmAdd').click();
    assert.ok(await button.isDisabled());
    await submit.click();
    await page.getByText('建單失敗',{exact:true}).waitFor();
    assert.ok(await button.isDisabled());
    createFailed=false;
    await submit.click();
    await page.locator('[data-issue]').waitFor();
    await page.locator('[data-ticket="0"] [data-submit]:enabled').waitFor();
    assert.ok(await button.isEnabled(), 'An issued key counts even when links are pending');
    await button.click();
    assert.equal(await page.locator('#trmProgressKeys').innerText(),'TRM-90001');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'trmProgress');
    assert.equal(requests.length,0);

    const state = await snapshot(), [first,draft] = state.tickets;
    const second = {...first,key:'TRM-90002',type:'SIT',farms:['Farm2']};
    const third = {...first,key:'TRM-90003',farms:[]};
    state.tickets=[first,second,draft,third,first];
    await restore(state);
    await page.locator('#trmSources [data-source]').fill('TRM-9999');
    const before = await snapshot();
    await page.locator('.trm-toolbar').evaluate(el=>{el.scrollIntoView();document.querySelector('main').scrollBy(0,-26);});
    await page.waitForTimeout(200);
    assert.equal(await button.evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(0, 88, 199)');
    if (evidenceDirectory) await page.screenshot({path:path.join(evidenceDirectory,'trm-progress-v312-product.png'),
      animations:'disabled',clip:{x:0,y:0,width:1440,height:840}});
    await button.click();
    assert.equal(await page.locator('#trmProgressKeys').innerText(),'TRM-90001、TRM-90002、TRM-90003');
    await page.locator('#mFoot .neutral').click();
    assert.equal(requests.length,0);
    hold = new Promise(resolve=>{release=resolve;});
    const pending = page.waitForRequest('**/api/jira/deployment/progress');
    await confirm(); await pending;
    assert.ok(await button.isDisabled());
    await button.evaluate(b=>b.click());
    assert.equal(await page.locator('#scrim.on').count(),0);
    release(); hold=null;
    await waitDone();
    const expected = [1,2,3].map(n=>['POST','fixture',{key:'TRM-9000'+n}]);
    assert.deepEqual(requests,expected);
    assert.match(await status.innerText(),/已更新 1 張.*In Progress 的有 1 張.*1 張未完成[\s\S]*TRM-90002.*無法直接/);
    assert.deepEqual(await snapshot(),before);
    denied=false;
    await confirm(); await waitDone();
    assert.deepEqual(requests,[...expected,...expected]);
    assert.match(await status.innerText(),/已更新 1 張.*In Progress 的有 2 張/);
    assert.doesNotMatch(await status.innerText(),/未完成|TRM-90002/);

    hold = new Promise(resolve=>{release=resolve;});
    const sent = page.waitForRequest('**/api/jira/deployment/progress');
    await confirm(); await sent;
    await restore({...state,tickets:[draft]});
    release(); hold=null;
    await page.waitForFunction(()=>document.querySelector('#trmProgress').disabled && !document.querySelector('#trmProgressStatus').textContent);
    await restore(state);
    await waitDone();
    assert.equal(requests.length,7,'Loading another document cancels unsent keys');
    assert.equal(await status.innerText(),'');
    await page.evaluate(()=>{const template=trmComposer.templateSnapshot();trmComposer.applyTemplate(template);trmComposer.render();});
    assert.ok(await button.isDisabled());
    assert.deepEqual(errors,[]);
    return {result:'passed',browser:browser.version(),requests:requests.length,externalRequests:0};
  } finally { release?.(); await context.close(); }
};
