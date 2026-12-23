const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function outputFarmSelectionJourney(browser, root) {
  const context = await browser.newContext({ viewport:{width:1280,height:800}, serviceWorkers:'block' });
  const errors = [];
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copied = text; } }
    }));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'ged-qa.test') {
        if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (url.pathname === '/design') return route.fulfill({path:path.join(root,'docs/ai-team/design/release-tool-design.html')});
        if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (url.pathname === '/api/session') return route.fulfill({json:{csrf:'fixture',live:false}});
        if (url.pathname === '/api/templates') return route.fulfill({json:{ok:true}});
      }
      errors.push(url.pathname);
      return route.abort();
    });
    for (const kind of ['product','design']) {
      const page = await context.newPage();
      page.on('pageerror', err => errors.push(err.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
      const el = sel => page.locator(sel);
      await el('[data-nav=output]').click();
      const all = el('#selectAllContentFarms');
      const farm = name => el('#outEnvs [data-farm="'+name+'"] input[type=checkbox]');
      const notes = el('.farm-heading + .farm-notes');
      assert.deepEqual(await notes.locator('li').allTextContents(), [
        'S1沒有彩票', 'S1、Farm2沒有ICS', 'B2B沒有CBS'
      ]);
      assert.equal(await notes.evaluate(n => getComputedStyle(n).color), 'rgb(185, 28, 28)');
      const unchecked = () => el('#outEnvs [data-farm]').evaluateAll(rows =>
        rows.filter(row => !row.querySelector('input[type=checkbox]').checked).map(row => row.dataset.farm));
      assert.equal(await el('#outEnvs [data-farm]').count(), 14);
      assert.deepEqual(await unchecked(), ['FarmS1','DCS','DCS PCSO','Lotto PCSO']);
      await farm('FarmS1').check();
      await farm('Farm2').uncheck();
      await el('[data-otab=templates]').click();
      assert.equal(await notes.isVisible(), false);
      await el('[data-otab=preview]').click();
      assert.deepEqual(await unchecked(), ['Farm2','DCS','DCS PCSO','Lotto PCSO']);
      const draft = await page.evaluate(() => trmComposer.templateSnapshot());
      await farm('Farm2').check();
      await page.evaluate(state => { trmComposer.applyTemplate(state); renderOut(); }, draft);
      assert.deepEqual(await unchecked(), ['Farm2','DCS','DCS PCSO','Lotto PCSO']);
      if (kind === 'product') {
        const saved = await page.evaluate(() => snapshot());
        await farm('DCS').check();
        await page.evaluate(doc => applyDoc(doc), saved);
        assert.deepEqual(await unchecked(), ['Farm2','DCS','DCS PCSO','Lotto PCSO']);
      }
      await page.evaluate(() => {
        rt = ['Orders','Billing','Skipped','Empty'].map((job,i) => ({
          a:'DEV '+job, b:'', c:i===1?'apply.lst':'N/A', d:'SIT '+job, e:i===3?'':'9'
        }));
        su = rt.map((r,i) => ({alias:r.a, sit:r.d, uat:'UAT '+i, uatNo:i===1?'':'7',
          rollbackNo:'6', incl:i!==2, wl:false, scriptEnvs:i===1?{DCS:'apply.lst'}:{} }));
        const env = (name,bind,incl=true) => ({name,url:'https://jenkins.example.test/',wlL:'',vnL:'',wlS:'',vnS:'',
          rows:[{incl,bind,group:'Services',prod:name+' service',wl:'',vn:'',manual:'',remark:'',upload:'',sort:1}]});
        envs = [env('CN Farm1',0),env('VN Farm1',0),env('DCS',1),env('CN Farm2',1),
          env('CN Farm3',0,false),env('CN Farm4',2),env('CN Farm5',3)];
        OUT_ENVS.forEach((n,i) => {outSel[n]={on:n==='Farm1'||n==='Farm5',sort:n==='DCS'?1:10+i};});
        dirty = false;
        renderOut();
      });
      const state = async (count, checked, mixed, disabled=false) => {
        assert.equal(await el('#contentFarmCount').innerText(), count);
        assert.equal(await all.isChecked(),checked);
        assert.equal(await all.evaluate(c => c.indeterminate),mixed);
        assert.equal(await all.isDisabled(),disabled);
      };
      assert.equal(await all.count(),1);
      await state('1 / 2',false,true);
      assert.equal(await farm('Farm5').isChecked(),true);
      const order = await page.evaluate(() => orderedFarms());
      await el('.farm-select-all').click();
      await state('2 / 2',true,false);
      assert.deepEqual(await page.evaluate(() => picked()),['DCS','Farm1']);
      assert.deepEqual(await page.evaluate(() => orderedFarms()),order);
      assert.equal(await page.evaluate(() => dirty),true);
      assert.equal(await el('#btnCopyAll').isDisabled(),true);
      assert.match(await el('#outChecks').innerText(),/UAT No/);
      await farm('DCS').uncheck();
      await state('1 / 2',false,true);
      assert.equal(await el('#btnCopyAll').isEnabled(),true);
      await page.evaluate(() => { su[1].uatNo='8'; });
      await all.press('Space');
      for (const mode of ['V','W']) {
        await el('[data-mode='+mode+']').click();
        await state('2 / 2',true,false);
        await el('#btnCopyAll').click();
        const text = await el('#outPre').textContent();
        assert.equal(await page.evaluate(() => window.copied),text);
        assert.match(text,/DCS service[\s\S]+CN Farm1 service[\s\S]+VN Farm1 service/);
        assert.doesNotMatch(text,/Farm[2345] service|全選有內容|沒有彩票|沒有ICS|沒有CBS/);
        await el('#btnCopyEach').click();
        assert.deepEqual(await el('#mBody [data-ce]').evaluateAll(items => items.map(b => b.dataset.ce)),['DCS','Farm1']);
        await el('#mFoot button').click();
      }
      await el('[data-otab=templates]').click();
      assert.equal(await all.isVisible(),false);
      await el('[data-otab=preview]').click();
      await all.uncheck();
      await state('0 / 2',false,false);
      assert.deepEqual(await page.evaluate(() => picked()),[]);
      assert.equal(await el('#btnCopyAll').isDisabled(),true);
      await page.evaluate(() => {rt=[]; renderOut();});
      await state('0 / 0',false,false,true);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
