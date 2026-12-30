const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function suExcelPaste(browser,root){
  const context = await browser.newContext({permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block'});
  const errors = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',route=>{
      const url = new URL(route.request().url());
      if (url.hostname!=='ged-qa.test') { errors.push(url.hostname); return route.abort(); }
      if (url.pathname==='/') return route.fulfill({path:path.join(root,'app/index.html')});
      if (url.pathname.endsWith('.svg')) return route.fulfill({body:'<svg/>',contentType:'image/svg+xml'});
      if (url.pathname==='/api/session') return route.fulfill({json:{csrf:'test',jenkinsBase:'https://uat.example.test/'}});
      if (url.pathname==='/api/templates') return route.fulfill({json:{}});
      errors.push(url.pathname);
      return route.abort();
    });
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.includes('本機服務就緒'));
    await page.click('[data-nav="situat"]');
    await page.click('#btnClearSu');
    await page.click('#mFoot .danger');
    const paste = async (field,text,i)=>{
      const target = i===undefined ? '#suGrid th[data-paste-field="'+field+'"]'
        : '#suGrid tr[data-i="'+i+'"] input[data-f="'+field+'"]';
      await page.click(target);
      await page.evaluate(value=>navigator.clipboard.writeText(value),text);
      await page.keyboard.press('Control+v');
    };
    const contents = () => page.evaluate(()=>su.map(r=>[r.alias,r.sit,r.uat]));
    await paste('alias','C 別稱\r\n第一筆\r\n\r\n第三筆\r\n\r\n');
    assert.deepEqual(await contents(),[['第一筆','',''],['','',''],['第三筆','','']]);
    await paste('sit','SIT  1\r\nSIT 2\r\nSIT 3\r\n');
    await paste('uat','UAT 2\nUAT 3\nUAT 4',1);
    assert.deepEqual(await contents(),[['第一筆','SIT  1',''],['','SIT 2','UAT 2'],
      ['第三筆','SIT 3','UAT 3'],['','','UAT 4']]);
    await page.evaluate(()=>{
      rt = ['SIT  1','SIT 3'].map((d,i)=>({a:'Dev '+i,b:'3',c:'N/A',d,e:String(i+5)}));
      su[1].p={uat:90,rb:89}; su[2].p={uat:88,rb:87};
      su[1].rollbackNo='81'; su[2].rollbackNo='80';
      su[2].wl=true; su[2].scriptEnvs={CN:'fixture.lst'};
      renderSu();
    });
    await paste('uat','UAT 2\r\nUAT New',1);
    assert.deepEqual(await page.evaluate(()=>su.slice(1,3).map(r=>[r.p?.uat??null,r.rollbackNo??null])),[[90,'81'],[null,null]]);
    assert.deepEqual(await page.evaluate(()=>[su[2].wl,su[2].scriptEnvs]),[true,{CN:'fixture.lst'}]);
    assert.equal(await page.getAttribute('#suGrid tr[data-i="2"] [data-copy-uat]','data-copy-uat'),'https://uat.example.test/job/UAT%20New');
    await page.check('#onlyThis');
    assert.equal(await page.locator('#suGrid tbody tr').count(),2);
    await paste('alias','"西區\r\n節點"\r\n"東區 ""新"""',0);
    const snapshot = await contents();
    assert.deepEqual(snapshot.map(r=>r[0]),['西區 節點','','東區 "新"','']);
    await paste('sit','wrong 1\r\nwrong 2\r\nwrong 3',0);
    await paste('alias','other\tcolumn\r\nmore\ttext',0);
    assert.deepEqual(await contents(),snapshot);
    await page.uncheck('#onlyThis');
    await paste('alias','new 2\r\nnew 3',1);
    assert.deepEqual(await page.evaluate(()=>snapshot().su.map(r=>r.alias)),['西區 節點','new 2','new 3','']);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
