const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function outputListOrderJourney(browser, root) {
  const context = await browser.newContext({ serviceWorkers:'block' });
  const errors = [];
  try {
    await context.addInitScript(() => Object.defineProperty(navigator,'clipboard',{
      value:{writeText:async text=>{window.copied=text;}}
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
      await page.evaluate(() => {
        rt = [{a:'DEV DB',b:'1',c:'patch.lst',d:'SIT DB',e:'198 199'}, {a:'DEV BO',b:'1',c:'N/A',d:'SIT BO',e:'31'}];
        su = rt.map((r,i)=>({alias:r.a,sit:r.d,uat:'UAT '+i,wl:!!i,incl:true,uatNo:i?'9':'83',rollbackNo:'8',p:null,scriptEnvs:i?{}:{FarmH1:'patch.lst'}}));
        const row = (prod,group,bind,sort=1) => ({prod,group,bind,sort,incl:true,wl:'',vn:bind?'H1-LGS-GWBO01':'',manual:'',remark:'',upload:''});
        const table = (name,rows) => ({name,rows,url:'https://jenkins.example.test/',wlL:'WL',wlS:'WL',vnL:'VN WL',vnS:'VN WL'});
        envs = [
          table('CN FarmH1', [row('LGS Patch DB','LottoCN.FarmH1',0), row('CN BO','LottoCN.FarmH1',1)]),
          table('VN FarmH1', [row('VN BO','LottoVN.FarmH1',1), row('Console Gateway BO','',1,'1'), row('Second DB','Admin',0)])
        ];
        OUT_ENVS.forEach((name,i)=>{outSel[name]={on:name==='FarmH1',sort:i};});
        envIdx=0;
      });
      const click = selector => page.locator(selector).click();
      await click('[data-nav=output]');
      const original = await page.evaluate(()=>JSON.stringify(envs));
      for (const mode of ['V','W']) {
        await click('[data-mode='+mode+']');
        const text = await page.locator('#outPre').textContent();
        assert.equal(text.split('\n')[1], '* Deployment LottoCN.FarmH1 DB Start');
        assert.deepEqual(text.split('\n').filter(l=>l.startsWith('| ')).map(l=>l.split('|')[1].trim()),
          ['LGS Patch DB','Second DB','CN BO','VN BO','Console Gateway BO']);
        if (mode === 'W') {
          assert.equal(text.match(/panel:title=Deployment H1-LGS-GWBO01 Start/g)?.length,1);
          assert.equal(text.match(/VN WL Stop/g)?.length,1);
          assert.equal(text.match(/VN WL Start/g)?.length,1);
        }
        await click('#btnCopyAll');
        assert.equal(await page.evaluate(()=>window.copied),text);
        await page.evaluate(()=>{window.copied='';});
        await click('#btnCopyEach');
        await click('[data-ce=FarmH1]');
        assert.equal(await page.evaluate(()=>window.copied),text);
        await click('#mFoot button');
      }
      assert.equal(await page.evaluate(()=>JSON.stringify(envs)),original);
      // A nonempty group must not move the shared panel ahead of the DB sections either.
      await page.evaluate(()=>{envs[1].rows[1].group='LottoVN.FarmH1';renderOut();});
      for (const mode of ['V','W']) {
        await click('[data-mode='+mode+']');
        const text = await page.locator('#outPre').textContent();
        assert.match(text,/LGS Patch DB[\s\S]+Second DB[\s\S]+CN BO[\s\S]+VN BO[\s\S]+Console Gateway BO/);
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
