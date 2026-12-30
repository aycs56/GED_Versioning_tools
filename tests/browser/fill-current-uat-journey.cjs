const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function fillCurrentUatJourney(browser, root) {
  const context = await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
  const calls = [], errors = [];
  let hold;
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      const json = (data, status=200) => route.fulfill({json:data, status});
      if (url.hostname === 'ged-qa.test') {
        if (url.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (url.pathname.endsWith('.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (url.pathname === '/api/session') return json({csrf:'fixture', live:false, jenkinsBase:'https://uat.example.test/'});
        if (url.pathname === '/api/templates') return json({ok:true});
        if (url.pathname === '/api/last-build') {
          const {url:jobUrl, previous} = route.request().postDataJSON();
          const job = decodeURIComponent(jobUrl.split('/').at(-1));
          calls.push([job, !!previous]);
          if (job === 'Orders  API') return json({ok:true,number:87,previousNumber:79});
          if (job === 'Patch DB') return json({ok:true,number:56});
          if (job === 'First') return previous
            ? json({ok:false,status:404,number:1,msg:'沒有上一筆建置'},404) : json({ok:true,number:1});
          if (job === 'Denied') return json({ok:false,msg:'讀取失敗'},403);
          if (job === 'Slow') {
            if (hold) {
              const started = hold;
              hold = null;
              await new Promise(resolve => started(resolve));
            }
            return json({ok:true,number:12,previousNumber:9});
          }
        }
      }
      errors.push(url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await require('./jenkins-fixture.cjs')(page);
    const jobs = ['Orders  API','Patch DB','Orders  API','Skipped','No version','Denied','First',''];
    const doc = {
      rt:jobs.map((name,i)=>({a:'DEV '+i,b:'1',c:i===1?'db.lst':'N/A',d:'SIT '+i,e:i===4?'':'18'})),
      su:jobs.map((uat,i)=>({uat,alias:'Service '+i,sit:'SIT '+i,incl:i!==3,
        uatNo:i===1?'':'7',rollbackNo:'5',p:i===2?{uat:7,rb:5}:null,scriptEnvs:{}})),
      envs:[{name:'CN Farm1',url:'',rows:[]}]
    };
    await page.evaluate(doc=>applyDoc(doc),doc);
    await page.locator('[data-nav=situat]').click();
    const button = page.getByRole('button',{name:'依照當前UAT版本號填寫', exact:true});
    const status = page.locator('#fillUatStatus');
    const g = i => page.locator('#suGrid tr[data-i="'+i+'"] [data-f=uatNo]');
    const values = () => page.evaluate(()=>su.map(row=>[uatNoOf(row),rollbackNoOf(row)]));
    const finish = () => page.waitForFunction(()=>!document.querySelector('#btnFillCurrentUat').disabled);
    await button.click();
    await finish();
    assert.deepEqual(await values(),[
      ['87','79'],['56','X'],['87','79'],['7','5'],['7','5'],['7','5'],['1',''],['7','5']
    ]);
    assert.deepEqual(calls.sort(),[
      ['Orders  API',true],['Patch DB',false],['Denied',true],['First',true],['First',false]
    ].sort());
    assert.equal(await g(0).inputValue(),'87');
    assert.equal(await page.locator('#suGrid tr[data-i="0"] [data-rollback]').innerText(),'79');
    assert.equal(await page.evaluate(()=>su[2].p),null);
    assert.equal(await page.evaluate(()=>dirty),true);
    assert.match(await status.innerText(),/已填寫 4 \/ 6/);
    assert.match(await status.innerText(),/已保留原值/);
    assert.match(await status.innerText(),/H 欄留白/);
    const updated = await page.evaluate(()=>snapshot());
    await page.evaluate(doc=>applyDoc(doc),updated);
    assert.equal(await g(0).inputValue(),'87');
    await page.evaluate(()=>{su.forEach(r=>r.incl=false);renderSu();});
    await button.click();
    assert.match(await status.innerText(),/目前沒有/);
    assert.equal(calls.length,5);

    // Neither manual edits nor a newly opened file may be overwritten by a late response.
    const slow = {...doc, su:[{...doc.su[0],uat:'Slow'}]};
    for (const edit of ['manual','reopen']) {
      await page.evaluate(doc=>applyDoc(doc),slow);
      const started = new Promise(resolve=>{hold=resolve;});
      await button.click();
      const release = await started;
      assert.ok(await button.isDisabled());
      if (edit==='manual') {
        await g(0).fill('777');
        // Committing G starts its own lookup for H. Complete it before the older batch returns.
        await g(0).blur();
        await page.waitForFunction(()=>rollbackNoOf(su[0])==='9');
      } else await page.evaluate(doc=>applyDoc(doc),doc);
      release();
      await finish();
      assert.equal(await g(0).inputValue(),edit==='manual'?'777':'7');
    }
    assert.deepEqual(calls.slice(5),[['Slow',true],['Slow',true],['Slow',true]]);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
