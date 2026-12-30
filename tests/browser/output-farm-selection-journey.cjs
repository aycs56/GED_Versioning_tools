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
      await page.goto('https://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
      const el = sel => page.locator(sel);
      await el('[data-nav=output]').click();
      const all = el('#selectAllContentFarms');
      const farm = name => el('#outEnvs [data-farm="'+name+'"] input[type=checkbox]');
      const notes = el('.farm-heading + .farm-notes');
      assert.deepEqual(await notes.locator('label span:first-child').allTextContents(), [
        'S1沒有彩票', 'S1、Farm2沒有ICS', 'B2B沒有CBS'
      ]);
      assert.deepEqual(await notes.locator('input + span').allTextContents(), ['彩票上版','ICS上版','CBS上版']);
      assert.equal(await notes.evaluate(n => getComputedStyle(n).color), 'rgb(185, 28, 28)');
      const unchecked = () => el('#outEnvs [data-farm]').evaluateAll(rows =>
        rows.filter(row => !row.querySelector('input[type=checkbox]').checked).map(row => row.dataset.farm));
      assert.equal(await el('#outEnvs [data-farm]').count(), 14);
      if (kind === 'product') {
        assert.equal(await all.isDisabled(), true);
        assert.equal((await unchecked()).length, 14);
      }
      const groups = notes.getByRole('checkbox');
      assert.equal(await groups.count(), 3);
      const group = name => notes.getByRole('checkbox', {name, exact:true});
      const lottery = group('彩票上版'), ics = group('ICS上版'), cbs = group('CBS上版');
      const positions = await groups.evaluateAll(inputs => inputs.map(input => ({
        note:input.previousElementSibling.getBoundingClientRect().right,
        box:input.getBoundingClientRect().left, right:input.getBoundingClientRect().right,
        text:input.nextElementSibling.getBoundingClientRect().left
      })));
      assert.ok(positions.every(p => p.note < p.box && p.right < p.text && p.box === positions[0].box));
      const activeGroups = () => groups.evaluateAll(inputs => inputs.map(input => input.checked));
      assert.deepEqual(await activeGroups(), [false, false, false]);
      const originalOrder = await page.evaluate(() => orderedFarms());
      const expectFarms = async names => {
        const checked = await el('#outEnvs [data-farm]').evaluateAll(rows =>
          rows.filter(row => row.querySelector('[type=checkbox]').checked).map(row => row.dataset.farm));
        assert.deepEqual(checked, originalOrder.filter(name => names.includes(name)));
        assert.equal(checked.length, names.length);
        assert.deepEqual(await page.evaluate(() => orderedFarms()), originalOrder);
      };
      const populated = await el('#outEnvs [data-farm]:has(.b-ok)').evaluateAll(rows => rows.map(row => row.dataset.farm));
      await expectFarms(populated);
      assert.equal(await all.isChecked(), populated.length > 0);
      await page.evaluate(() => {
        rt = [{a:'DEV Test', b:'', c:'N/A', d:'SIT Test', e:'9'}];
        su = [{alias:'Test', sit:'SIT Test', uat:'UAT Test', uatNo:'7', incl:true, scriptEnvs:{}}];
        envs = ['CN Farm1','VN Farm1','DCS','DCS PCSO'].map(name => ({
          name, url:'', rows:[{bind:0, incl:name !== 'DCS PCSO', group:'Test', prod:'Service', wl:'', vn:''}]
        }));
        dirty = false;
      });
      const savedFarms = await page.evaluate(() => {
        const selection = trmComposer.templateSnapshot().outSel;
        return OUT_ENVS.filter(name => selection[name].on);
      });
      assert.deepEqual(savedFarms, ['Farm1','DCS']);
      await el('[data-nav=output]').click();
      await expectFarms(['Farm1','DCS']);
      assert.equal(await all.isChecked(), true);
      assert.equal(await el('#contentFarmCount').innerText(), '2 / 2');
      assert.equal(await page.evaluate(() => dirty), false);
      assert.equal(await el('[data-mode=V]').getAttribute('aria-selected'), 'true');
      await el('[data-otab=trm]').click();
      const trmFormat = el('[name="trm-mode"]:checked');
      assert.equal(await trmFormat.inputValue(), 'W');
      assert.deepEqual(await el('#trmPalette [data-chip]').evaluateAll(chips => chips.map(c => c.dataset.chip)), ['Farm1','DCS']);
      await el('[name="trm-mode"][value=V]').check();
      await el('[data-otab=preview]').click();
      await farm('DCS').uncheck();
      await el('[data-nav=output]').click();
      await expectFarms(['Farm1']);
      const lotteryFarms = ['Farm1','Farm2','Farm3','Farm4','Farm5','Farm6','Farm7','FarmS2','FarmH1','B2B'];
      const icsFarms = ['Farm1','Farm3','Farm4','Farm5','Farm6','Farm7','FarmS2','FarmH1','B2B'];
      const cbsFarms = ['Farm1','Farm2','Farm3','Farm4','Farm5','Farm6','Farm7','FarmS1','FarmS2','FarmH1'];
      await ics.press('Space');
      await expectFarms(icsFarms);
      await lottery.check();
      await expectFarms(lotteryFarms);
      await notes.getByText('CBS上版', {exact:true}).click();
      await expectFarms([...cbsFarms, 'B2B']);
      assert.deepEqual(await activeGroups(), [true, true, true]);
      await lottery.uncheck();
      await expectFarms([...cbsFarms, 'B2B']);
      await ics.uncheck();
      await expectFarms(cbsFarms);
      await el('[data-otab=trm]').click();
      assert.equal(await trmFormat.inputValue(), 'V');
      assert.deepEqual(await el('#trmPalette [data-chip]').evaluateAll(chips => chips.map(c => c.dataset.chip)),
        originalOrder.filter(name => cbsFarms.includes(name)));
      await el('[data-otab=preview]').click();
      assert.deepEqual(await activeGroups(), [false, false, true]);
      await cbs.uncheck();
      await expectFarms([]);
      await notes.getByText('S1沒有彩票', {exact:true}).click();
      await expectFarms(lotteryFarms);
      await cbs.check();
      await expectFarms([...cbsFarms, 'B2B']);
      await cbs.uncheck();
      await expectFarms(lotteryFarms);
      await farm('FarmS1').check();
      assert.deepEqual(await activeGroups(), [false, false, false]);
      await farm('Farm2').uncheck();
      await el('[data-otab=templates]').click();
      assert.equal(await notes.isVisible(), false);
      await el('[data-otab=preview]').click();
      assert.deepEqual(await unchecked(), ['Farm2','DCS','DCS PCSO','Lotto PCSO']);
      const draft = await page.evaluate(() => trmComposer.templateSnapshot());
      await lottery.check();
      await el('[data-otab=trm]').click();
      await el('[name="trm-mode"][value=W]').check();
      await page.evaluate(state => { trmComposer.applyTemplate(state); renderOut(); }, draft);
      assert.equal(await trmFormat.inputValue(), 'V');
      await el('[data-otab=preview]').click();
      assert.deepEqual(await activeGroups(), [false, false, false]);
      assert.deepEqual(await unchecked(), ['Farm2','DCS','DCS PCSO','Lotto PCSO']);
      if (kind === 'product') {
        const saved = await page.evaluate(() => snapshot());
        await cbs.check();
        await page.evaluate(doc => applyDoc({...doc, outSel:{}, trmComposer:undefined}), saved);
        await expectFarms(['Farm1','DCS']);
        await el('[data-otab=trm]').click();
        assert.equal(await trmFormat.inputValue(), 'W');
        await page.evaluate(doc => applyDoc(doc), saved);
        assert.equal(await trmFormat.inputValue(), 'V');
        await el('[data-otab=preview]').click();
        assert.deepEqual(await activeGroups(), [false, false, false]);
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
      await ics.check();
      await state('1 / 2',false,true);
      assert.equal(await page.evaluate(() => dirty),true);
      assert.match(await el('#outPre').innerText(), /CN Farm1 service/);
      assert.doesNotMatch(await el('#outPre').innerText(), /DCS service/);
      assert.deepEqual(await page.evaluate(() => picked()),order.filter(name => icsFarms.includes(name)));
      await el('#btnCopyAll').click();
      assert.equal(await page.evaluate(() => window.copied),await el('#outPre').textContent());
      assert.doesNotMatch(await page.evaluate(() => window.copied), /彩票上版|ICS上版|CBS上版/);
      await page.evaluate(() => { dirty = false; });
      await el('.farm-select-all').click();
      assert.deepEqual(await activeGroups(), [false, false, false]);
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
