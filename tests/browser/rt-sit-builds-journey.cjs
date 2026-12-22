const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function rtSitBuildsJourney(browser, root, evidenceDirectory) {
  const context = await browser.newContext({ viewport: {width: 1500, height: 1020}, serviceWorkers: 'block' });
  const defaultBase = 'https://dev-jenkins01.tc168.cloud/', calls = [], errors = [];
  let account = {base: defaultBase, user: '', set: false}, delayed, hold = false;
  const defaultJob = 'TCG SIT - 01 LGS Patch DB';
  const numbers = new Map([[defaultJob, 192], ['SIT Accounts', 105], ['SIT Orders', 32], ['SIT Reports', 78]]);
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value: {writeText: async value => { window.copied = value; }}}));
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      assert.equal(url.hostname, 'ged-qa.test');
      const json = value => route.fulfill({json:value});
      if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
      if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
      if (url.pathname === '/api/session') return json({csrf:'test',sitJenkins:account,credSet:true,credUser:'uat.writer',jenkinsBase:'https://uat.example.test/'});
      if (url.pathname === '/api/templates') return json(route.request().postDataJSON());
      if (url.pathname === '/api/last-build') return json({ok:true,number:26,result:'SUCCESS'});
      if (url.pathname === '/api/settings/sit-jenkins') {
        const body = route.request().postDataJSON();
        account = body.clear ? {base:defaultBase,user:'',set:false} : {base:body.base,user:body.user,set:true};
        return json(account);
      }
      if (url.pathname === '/api/release-trm/sit-builds') {
        const {base,jobs} = route.request().postDataJSON();
        assert.equal(base,account.base); assert.deepEqual([...new Set(jobs)],jobs); calls.push(jobs);
        const builds = jobs.map(job => numbers.has(job) ? {job,number:numbers.get(job)} : {job,error:'無法讀取 SIT 最新建置號'});
        if (hold) { hold = false; await new Promise(resolve => { delayed = resolve; }); }
        return json({builds});
      }
      errors.push(url.pathname); return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const go = screen => page.locator('[data-nav="' + screen + '"]').click();
    const paste = rows => page.locator('#rtGrid tbody [data-k=a]').first().evaluate((td, data) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', data.map(row => row.join('\t')).join('\n'));
      td.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles:true, cancelable:true}));
    }, rows);
    await page.goto('http://ged-qa.test/');
    await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await go('settings');
    assert.equal(await page.locator('#sitCredBase').inputValue(),defaultBase);
    const boxes = await Promise.all(['#sitCredBase','#sitProbeJob','#jBase','#jProbeJob'].map(id => page.locator(id).boundingBox()));
    assert.equal(boxes[0].y,boxes[1].y); assert.equal(boxes[0].width,boxes[2].width);
    await page.locator('#sitCredBase').fill('https://sit.example.test/job/team/job/');
    await page.locator('#sitCredUser').fill('sit.reader');
    await page.locator('#sitCredToken').fill('fixture');
    await page.locator('#saveSitCred').click();
    await page.getByText('已儲存 SIT 設定',{exact:true}).waitFor();
    assert.equal(await page.locator('#jUser').inputValue(),'uat.writer');
    assert.equal(await page.locator('#sitCredToken').inputValue(),'');
    assert.equal(await page.locator('#sitProbeJob').inputValue(),defaultJob);
    await page.locator('#probeSitBuild').click();
    await page.getByText('最新建置 #192',{exact:true}).waitFor();
    assert.deepEqual(calls.at(-1),[defaultJob]);
    if (evidenceDirectory) await page.locator('[aria-labelledby=sitCredTitle]').screenshot({path:path.join(evidenceDirectory,'rt-sit-settings.png')});
    await page.locator('#sitProbeJob').fill('Unknown'); await page.locator('#probeSitBuild').click();
    await page.locator('#sitProbeState.b-err').waitFor();
    await go('releasetrm');
    assert.equal(await page.locator('#rtSitBase').inputValue(),account.base);
    assert.equal(await page.locator('#rtDevBase').inputValue(),defaultBase);
    const jobs = [
      ['DEV Accounts','104','N/A','SIT Accounts','102 104'],
      ['DEV Orders','32','N/A','SIT Orders','32'],
      ['DEV Reports','79','N/A','SIT Reports','79'],
      ['DEV Billing','18','N/A','SIT Billing','18'],
      ['DEV Portal','21','N/A','SIT Portal','待確認'],
      ['DEV Search','62','N/A','SIT Search',''],
      ['DEV Empty','','N/A','SIT Empty',''],
      ['DEV Accounts','105','N/A','SIT Accounts','105']
    ];
    await paste([['範例服務'],['DEV job','DEV BUILD #','Script List','SIT job','SIT BUILD #'],...jobs]);
    const count = page.locator('#rtGrid thead th:last-child #rtFCount');
    const expectCount = async n => assert.equal(await count.textContent(), '共 ' + n + ' 筆');
    await expectCount(5); // Count each populated cell once, including duplicate jobs, before Jenkins replies.
    const warning = page.locator('#rtSitReview .warn'), error = page.locator('#rtSitReview .err');
    await page.waitForFunction(() => document.querySelector('#rtSitReview .warn')?.textContent.includes('F4、F6'));
    assert.match(await warning.innerText(),/2 列/); assert.match(await error.innerText(),/3 列.*F7、F8、E9/);
    assert.equal(await page.locator('#rtGrid td.sit-gap').count(),2);
    assert.equal(await page.locator('#rtGrid [data-k=e].rt-sit-error').count(),1);
    assert.deepEqual(calls.at(-1),['SIT Accounts','SIT Orders','SIT Reports','SIT Billing']);
    await expectCount(5); // A failed lookup with a version still counts. Error text by itself does not.
    assert.match(await page.locator('#rtGrid tr[data-i="2"] [data-f]').innerText(),/104\s+SIT 最新 105/);
    if (evidenceDirectory) {
      await page.setViewportSize({width:1500,height:1350});
      await page.locator('#toast.on').waitFor({state:'hidden'});
      await page.locator('#releasetrm h1').scrollIntoViewIfNeeded();
      await page.locator('#releasetrm').screenshot({path:path.join(evidenceDirectory,'rt-sit-review.png')});
    }
    await page.locator('#btnCopyJira').click();
    assert.match(await page.evaluate(() => window.copied),/102 104/);
    assert.doesNotMatch(await page.evaluate(() => window.copied),/共 5 筆/);
    assert.equal(await page.evaluate(() => snapshot().rt[2].e),'102 104');
    const version = page.locator('#rtGrid tr[data-i="2"] [data-k=e]');
    await version.fill('');
    await expectCount(4);
    await version.fill('0');
    await expectCount(5);
    await version.fill('105');
    await expectCount(5);
    await page.waitForFunction(() => document.querySelector('#rtSitReview .warn')?.textContent.includes('1 列'));
    await page.locator('#rtGrid tr[data-i="7"] [data-k=b]').fill('');
    assert.doesNotMatch(await error.innerText(),/E9/);
    hold = true;
    await paste([['DEV old','3','N/A','SIT Old','3']]);
    await page.waitForRequest(req => req.url().endsWith('/sit-builds') && req.postDataJSON().jobs.includes('SIT Old'));
    await paste([['DEV Orders','32','N/A','SIT Orders','32']]);
    await page.waitForFunction(() => document.querySelector('#rtGrid [data-f]').textContent === '32');
    const oldResponse = page.waitForResponse(res => res.url().endsWith('/sit-builds') && res.request().postDataJSON().jobs.includes('SIT Old'));
    delayed(); delayed = undefined; await oldResponse;
    assert.equal(await page.locator('#rtSitReview').innerText(),'');
    await expectCount(1);

    // A template can have an exact QA name but a collapsed SIT_UAT label.
    const exact = 'SIT - 35  Sample Deployment', label = 'SIT - 35 Sample Deployment';
    numbers.set(exact, 10);
    const existing = await page.evaluate(({exact,label}) => {
      const template = tplById('t1');
      template.rt = [['DEV Sample','','N/A',exact,'']];
      template.su[0] = {alias:'Sample',sit:label,uat:'UAT  Sample'};
      applyBundle(template,{remember:false});
      return [rt[0].d,su[0].sit,template.su[0].sit,su[0].uat];
    },{exact,label});
    assert.deepEqual(existing,[exact,exact,label,'UAT  Sample']);
    await expectCount(0);
    await paste([['DEV Sample','11','N/A',label,'10']]);
    await page.waitForFunction(() => document.querySelector('#rtGrid [data-f]').textContent === '10');
    assert.deepEqual(calls.at(-1),[exact]);
    assert.equal(await page.locator('#rtCallouts').innerText(),'');
    assert.equal(await page.evaluate(()=>derive(0).ver),'10');
    await page.locator('#btnCopyJira').click();
    assert.match(await page.evaluate(()=>window.copied),/35%20%20Sample%20Deployment/);
    const reopened = await page.evaluate(label=>{
      const doc=snapshot();
      doc.rt[0].d=label; doc.su[0].sit=label;
      applyDoc(doc);
      return [rt[0].d,su[0].sit,rt[0].e];
    },label);
    assert.deepEqual(reopened,[exact,exact,'10']);
    await expectCount(1);
    await paste([['DEV A','1','N/A',label,'1'],['DEV B','2','N/A',exact,'2']]);
    assert.deepEqual(await page.evaluate(()=>rt.map(row=>row.d)),[label,exact]);
    await expectCount(2);
    await paste([['DEV Orders','32','N/A','SIT Orders','32']]);
    await go('settings'); await page.locator('#clearSitCred').click();
    await page.locator('#mFoot').getByRole('button',{name:'清除 SIT 設定'}).click();
    await page.getByText('已清除 SIT 設定',{exact:true}).waitFor();
    assert.equal(await page.locator('#jUser').inputValue(),'uat.writer');
    await go('releasetrm'); assert.equal(await page.locator('#rtSitBase').inputValue(),defaultBase);
    assert.match(await error.innerText(),/F2/);
    assert.match(await page.locator('#rtGrid [data-f]').innerText(),/請先設定 SIT Jenkins 帳號/);
    await expectCount(1);
    const mapped = await page.evaluate(() => su.find(row => row.alias && row.sit && row.uat && !isDbName(row)).sit);
    await paste([['DEV ready','12','N/A',mapped,'12']]);
    await go('situat'); await page.locator('[data-push]').first().click();
    await page.locator('#confirmPush').waitFor();
    assert.equal(await page.locator('#confirmPush').isEnabled(),true);
    assert.match(await page.locator('#mBody').innerText(),/BUILD_NUMBER=12/);
    await page.locator('#mFoot').getByRole('button',{name:'取消'}).click();
    await go('releasetrm');
    await page.locator('#btnClearRt').click();
    await page.locator('#mFoot').getByRole('button',{name:'清空',exact:true}).click();
    await expectCount(0);
    assert.deepEqual(errors,[]);
  } finally { delayed?.(); await context.close(); }
};
