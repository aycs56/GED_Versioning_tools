const assert = require('node:assert/strict');
const path = require('node:path');
const { tsImport } = require('tsx/esm/api');

module.exports = async function jiraProdBuildsJourney(browser, root, evidenceDirectory) {
  const { prodBuildReport } = await tsImport('../../src/domain/jiraImport.ts', __filename);
  const context = await browser.newContext({viewport:{width:1440,height:900},locale:'zh-TW',serviceWorkers:'block'});
  const errors = [], requests = [];
  const session = {csrf:'fixture',jiraTokenSet:true,jiraDeployment:true,jiraDeploymentSourceCheck:true,
    jiraDeploymentUpdateFields:true,jiraDeploymentProdBuilds:true};
  const first = 'TRM-90001', second = 'TRM-90002';
  const header = '||SubSystem||Upload BUILD #||PROD BUILD #||Remark #||\n';
  const wiki = new Map([
    [first, ['A','B'].map(zone=>'** {panel:title=Deployment S2-LGS-VN02-'+zone+' Start}\n'+header+
      '|TCG LGW VN02-'+zone+' Deploy|34| |Upload/ Release|\n{panel}').join('\n')],
    [second, header+'|Weblogic Start|X|128 134| |\n|H5 A| | |skip|\n|H5 B| | | Skip |']
  ]);
  let hold, release;
  try {
    await context.addInitScript(()=>Object.defineProperty(navigator, 'clipboard', {
      value:{writeText:async text=>{window.copiedMessage=text;}}
    }));
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url());
      const json = (json,status=200) => route.fulfill({json,status});
      if (url.origin === 'https://ged-qa.test') {
        if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (url.pathname === '/api/session') return json(session);
        if (url.pathname === '/api/templates') return json({ok:true});
        if (url.pathname === '/api/jira/deployment/create') return json({key:first,sources:[]});
        if (url.pathname === '/api/jira/deployment/prod-builds') {
          const body = request.postDataJSON(), {key} = body;
          requests.push([request.method(),request.headers()['x-csrf'],body]);
          if (hold) await hold;
          if (!wiki.has(key)) return json({error:'無法讀取 <描述>'},403);
          return json({key,...prodBuildReport('',wiki.get(key))});
        }
      }
      errors.push(url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',error=>errors.push(error.message));
    const load = async () => {
      if (page.url()==='about:blank') await page.goto('https://ged-qa.test/#trm-prod');
      else await page.reload();
      await page.waitForFunction(()=>/^(本機服務|OpenVPN 共用)就緒/.test(document.querySelector('#stMsg').textContent));
    };
    await load();
    const button = page.locator('#prodCheck'), status = page.locator('#prodStatus'), results = page.locator('#prodResults');
    const tab = page.locator('#tab-prod');
    const pendingCount = async n => assert.equal(await tab.getAttribute('data-pending'),n ? String(n) : null);
    const copied = async control => {
      await page.evaluate(()=>{window.copiedMessage=null;});
      await control.press('Enter');
      return page.evaluate(()=>window.copiedMessage);
    };
    const versions = results.locator('[data-prod-versions]');
    const redeploy = results.locator('[data-prod-deploy]');
    const intro = 'Hi @psoPH, could you please fill in the missing version numbers for the following items in this ticket? Thank you.';
    const restore = state => page.evaluate(value=>trmComposer.restore(value), state);
    const check = async () => {
      await button.press('Enter');
      await page.locator('#prodCheck:enabled').waitFor();
    };
    assert.ok(await button.isDisabled());
    await pendingCount(0);
    assert.match(await status.innerText(),/先在.*建立工單/);
    await page.click('[data-otab="trm"]');
    await page.evaluate(()=>{
      document.querySelector('#jiraSrc').value='TRM-1234';
      rt=[{a:'DEV Test',b:'12',c:'N/A',d:'SIT Test',e:'14'}];
      su=[{alias:'Test',sit:'SIT Test',uat:'UAT Test',incl:true,uatNo:'15',scriptEnvs:{}}];
      envs=[{name:'Farm1',url:'https://example.test/',rows:[{incl:true,bind:0,group:'Test',prod:'Local preview',sort:1}]}];
      OUT_ENVS.forEach((f,i)=>outSel[f]={on:f==='Farm1',sort:i});
      trmComposer.render();
    });
    await page.click('#trmPalette [data-chip="Farm1"]');
    await page.click('#trmAdd');
    await page.click('[data-ticket="0"] [data-submit]');
    await page.locator('[data-issue]').waitFor();
    await pendingCount(1);
    await page.click('#tab-prod');
    await page.mouse.move(0,0);
    assert.match(await status.innerText(),/待檢查 1 張/);
    const state = await page.evaluate(()=>trmComposer.snapshot());
    const [issued,draft] = state.tickets;
    state.tickets=[issued,draft,{...issued,key:second,farms:[]},issued];
    await restore(state);
    const before = await page.evaluate(()=>trmComposer.snapshot());
    assert.match(await status.innerText(),/待檢查 2 張/);
    await pendingCount(2);
    await page.click('#tab-qa');
    const colors = await tab.evaluate(el=>{
      const animation=el.getAnimations().find(a=>a.animationName==='prod-pending');
      animation.pause();
      return [0,900,1800].map(time=>{animation.currentTime=time; return getComputedStyle(el).backgroundColor;});
    });
    assert.notEqual(colors[0],colors[1]);
    assert.equal(colors[0],colors[2]);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await tab.evaluate(el=>getComputedStyle(el).animationName),'none');
    await pendingCount(2);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await tab.click();
    await page.mouse.move(0,0);
    assert.deepEqual(requests,[]);
    await check();
    const expected = [first,second].map(key=>['POST','fixture',{key}]);
    assert.deepEqual(requests,expected);
    await pendingCount(0);
    assert.match(await status.innerText(),/已檢查 2 張工單，2 個項目未填 PROD BUILD #。已略過 2 個 skip/);
    assert.equal(await results.locator('section').count(),1);
    assert.deepEqual(await results.locator('a').allTextContents(),[first]);
    assert.equal(await results.locator('a').getAttribute('target'),'_blank');
    assert.ok((await results.locator('a').getAttribute('href')).endsWith('/browse/'+first));
    assert.deepEqual(await results.locator('td:first-child').allTextContents(),['TCG LGW VN02-A Deploy','TCG LGW VN02-B Deploy']);
    if (evidenceDirectory) await page.screenshot({path:path.join(evidenceDirectory,'trm-prod-v320-product.png'),
      animations:'disabled',clip:{x:0,y:0,width:1440,height:620}});
    assert.equal(await versions.count(),1);
    assert.equal(await redeploy.count(),2);
    assert.equal(await copied(versions),[intro,'https://jira.tc-gaming.co/jira/browse/TRM-90001',
      '- [S2-LGS-VN02-A] TCG LGW VN02-A Deploy','- [S2-LGS-VN02-B] TCG LGW VN02-B Deploy'].join('\n'));
    assert.equal(await copied(redeploy.nth(1)),
      'Hi @psoPH, could you please rerun the deployment for [S2-LGS-VN02-B] TCG LGW VN02-B Deploy? Thank you.');
    await page.setViewportSize({width:1280,height:850});
    await page.click('#tab-qa');
    await page.click('#tab-prod');
    assert.equal(requests.length,2);
    wiki.set(second,header+'|<script>test</script>|12| | |\n|No section|12| | |\n|Skip|12| |skip|');
    wiki.set(first,'* Deployment Same Start\n'+header+'|New A|1| | |\n|New B|1| | |');
    await check();
    assert.deepEqual(await results.locator('a').allTextContents(),[first,second]);
    assert.equal(await results.locator('script').count(),0);
    assert.match(await results.innerText(),/<script>test<\/script>/);
    assert.equal(await copied(versions.nth(1)),[intro,'https://jira.tc-gaming.co/jira/browse/TRM-90002',
      '- <script>test</script>','- No section'].join('\n'));
    assert.equal(await copied(redeploy.last()),
      'Hi @psoPH, could you please rerun the deployment for No section? Thank you.');
    assert.equal(await copied(redeploy.nth(1)),
      'Hi @psoPH, could you please rerun the deployment for [Same] New B? Thank you.');
    assert.ok(await results.evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.deepEqual(requests,[...expected,...expected]);
    wiki.delete(second);
    await check();
    assert.match(await status.innerText(),/1 張工單無法檢查.*2 個項目未填/);
    assert.match(await results.innerText(),/無法讀取 <描述>/);
    await pendingCount(1);
    assert.equal(await results.locator('section').last().locator('button').count(),0);
    for (const key of [first,second]) wiki.set(key,header+'|Deploy|56|57| |');
    await check();
    assert.match(await status.innerText(),/沒有漏填/);
    await pendingCount(0);
    assert.equal(await results.locator('button').count(),0);
    assert.equal(await results.innerText(),'');
    assert.deepEqual(await page.evaluate(()=>trmComposer.snapshot()),before);
    assert.deepEqual(requests,[...expected,...expected,...expected,...expected]);

    hold = new Promise(resolve=>{release=resolve;});
    const pending = page.waitForRequest('**/api/jira/deployment/prod-builds');
    await button.click(); await pending;
    await pendingCount(0);
    assert.ok(await button.isDisabled());
    await button.evaluate(el=>el.click());
    await restore({...state,tickets:[issued]});
    const response = page.waitForResponse('**/api/jira/deployment/prod-builds');
    release(); hold=null;
    await (await response).finished();
    await page.waitForLoadState('networkidle');
    assert.match(await status.innerText(),/待檢查 1 張/);
    await pendingCount(1);
    await page.evaluate(()=>trmComposer.applyTemplate(trmComposer.templateSnapshot()));
    await pendingCount(0);
    assert.ok(await button.isDisabled());
    assert.equal(await results.innerText(),'');
    session.jiraTokenSet=false;
    await load(); await restore(state); await button.click();
    assert.match(await status.innerText(),/Jira Token/);
    session.jiraDeploymentProdBuilds=false;
    await load(); await restore(state); await button.click();
    assert.match(await status.innerText(),/重新啟動/);
    session.shared=true;
    await load(); await restore(state);
    assert.ok(await button.isDisabled());
    assert.match(await status.innerText(),/主機/);
    await pendingCount(0);
    assert.equal(requests.length,9);
    assert.deepEqual(errors,[]);
  } finally { release?.(); await context.close(); }
};
