const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function releaseScriptListJourney(browser, root) {
  const context = await browser.newContext({ serviceWorkers:'block' });
  const errors = [];
  try {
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
      const initial = await page.evaluate(kind => {
        const rows = [{a:'DEV DB',b:'1',c:'a.lst\nb.lst',d:'SIT DB',e:'199'},
          {a:'DEV App',b:'2',c:'N/A',d:'SIT App',e:'5'}];
        const mappings = [{alias:'DB',sit:'SIT DB',uat:'UAT DB',wl:false,incl:true,uatNo:'83',p:null,
          scriptEnvs:{Farm1:'a.lstb.lst',Farm2:'mine.lst',Farm3:'a.lst\nb.lst'}}];
        const tables = [{name:'CN Farm1',url:'',wlL:'',vnL:'',wlS:'',vnS:'',rows:[]}];
        if (kind === 'product') applyDoc({rt:rows,su:mappings,envs:tables});
        else { rt=rows; su=mappings; envs=tables; renderRt(); }
        go('releasetrm');
        return {script:derive(0).script, wiki:rtToJira('',''), saved:su[0].scriptEnvs, original:mappings[0].scriptEnvs.Farm1};
      },kind);
      assert.equal(initial.script, 'a.lst,b.lst');
      assert.ok(initial.wiki.includes('|a.lst,b.lst|'));
      if (kind === 'product') {
        assert.deepEqual(initial.saved,{Farm1:'a.lst,b.lst',Farm2:'mine.lst',Farm3:'a.lst,b.lst'});
        assert.equal(initial.original,'a.lstb.lst');
      }
      const cell = k => page.locator('#rtGrid tbody tr[data-i="0"] td[data-k="'+k+'"]');
      const paste = (key,text,html='') => cell(key).evaluate((el,{text,html}) => {
        const clipboardData = new DataTransfer();
        clipboardData.setData('text/plain',text);
        if (html) clipboardData.setData('text/html',html);
        el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
      },{text,html});
      const rows = () => page.evaluate(() => rt.map(r=>[r.a,r.b,r.c,r.d,r.e]));
      const c = cell('c');
      await paste('c','x.lst,\r\n  y.lst\n\nz.lst\r');
      assert.equal(await c.textContent(),'x.lst,y.lst,z.lst');
      assert.deepEqual(await rows(),[['DEV DB','1','x.lst,y.lst,z.lst','SIT DB','199'],['DEV App','2','N/A','SIT App','5']]);
      await c.click();
      await c.press('End');
      await c.press('Enter');
      await page.keyboard.insertText('more.lst');
      await c.press('Shift+Enter');
      await page.keyboard.insertText('last.lst');
      assert.equal(await c.textContent(),'x.lst,y.lst,z.lst,more.lst,last.lst');
      assert.equal((await rows())[0][2],await c.textContent());
      await paste('a','DEV DB\t"2\n3"\t"one.lst\r\ntwo ""a"".lst"\tSIT DB\t"10\n11"\r\nDEV App\t4\tN/A\tSIT App\t5\r\n');
      assert.deepEqual(await rows(),[['DEV DB','2\n3','one.lst,two "a".lst','SIT DB','10\n11'],['DEV App','4','N/A','SIT App','5']]);
      await paste('c','"a.lst\nb.lst"\nc.lst','<table><tr><td>a.lst<br>b.lst</td></tr><tr><td>c.lst</td></tr></table>');
      assert.deepEqual((await rows()).map(r=>r[2]),['a.lst,b.lst','c.lst']);
      const templateRows = [
        ['B/F_DCS','','','',''],
        ['DEV job','DEV BUILD #','Script List','SIT job','SIT BUILD #'],
        ['DEV DB','','a.lst\nb.lst','SIT DB',''],
        ['DEV App','','N/A','SIT App',''],
        ['DEV Patch','','old.sql','SIT Patch','']
      ];
      await page.evaluate(rows => { tplById('t1').rt = rows; }, templateRows);
      await page.locator('[data-nav="templates"]').click();
      await page.locator('[data-tl="t1"]').click();
      await page.locator('#mFoot').getByRole('button', {name:'取消'}).click();
      assert.deepEqual((await rows()).map(r=>r[2]), ['a.lst,b.lst','c.lst']);
      await page.locator('[data-tl="t1"]').click();
      await page.locator('#mFoot').getByRole('button', {name:'載入模板'}).click();
      await page.locator('[data-nav="releasetrm"]').click();
      assert.deepEqual(await page.locator('#rtGrid tbody [data-k=c]').allTextContents(), ['', 'Script List', '', 'N/A', '']);
      assert.deepEqual(await page.evaluate(() => tplById('t1').rt), templateRows);
      assert.doesNotMatch(await page.evaluate(() => rtToJira('','')), /a\.lst|b\.lst|old\.sql/);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
