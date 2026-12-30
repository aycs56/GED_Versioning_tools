const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function jenkinsTemplateJourney(browser, root) {
  const context = await browser.newContext({serviceWorkers:'block'});
  const errors = [], requests = [];
  const legacy = {dev:'https://legacy-dev.example.test/',sit:'https://legacy-sit.example.test/'};
  let library;
  await context.route('**/*', async route=>{
    const url = new URL(route.request().url());
    const json = data=>route.fulfill({json:data});
    if (url.hostname!=='ged-qa.test') { errors.push(url.hostname); return route.abort(); }
    if (url.pathname==='/') return route.fulfill({path:path.join(root,'app/index.html')});
    if (url.pathname.endsWith('.svg')) return route.fulfill({contentType:'image/svg+xml',body:'<svg/>'});
    if (url.pathname==='/api/session') return json({csrf:'test',jiraDraftTemplates:true,templates:library,
      releaseTrmJenkins:legacy,jenkinsBase:'https://old.example.test/',sitJenkins:{base:legacy.sit,set:false}});
    if (url.pathname==='/api/templates') {
      library = route.request().postDataJSON();
      return json(library);
    }
    if (['/api/last-build','/api/release-trm/sit-builds'].includes(url.pathname)) {
      const data = route.request().postDataJSON();
      requests.push(data);
      return json(data.jobs?{builds:data.jobs.map(job=>({job,number:22}))}:{ok:true,number:19,msg:'OK'});
    }
    errors.push(url.pathname);
    return route.abort();
  });
  try {
    let p;

    const load = async ()=>{
      if (p) await p.close();
      p = await context.newPage();
      p.setDefaultTimeout(5500);
      p.on('pageerror',err=>errors.push(err.message));
      await p.goto('https://ged-qa.test/#settings');
      await p.waitForFunction(()=>document.querySelector('#stMsg').textContent.includes('服務就緒'));
    };
    const fields = ['devSettingsBase','sitCredBase','jBase','jProbeJob','sitProbeJob'];
    const first = ['https://dev.example.test/','https://sit.example.test/','https://uat.example.test/','UAT A','SIT A'];
    const fill = async values=>{
      for (const [i,id] of fields.entries()) await p.fill('#'+id,values[i]);
    };
    const values = () => p.evaluate(ids=>ids.map(id=>document.getElementById(id).value),fields);
    await load();
    assert.deepEqual((await values()).slice(0,3),[legacy.dev,legacy.sit,'https://old.example.test/']);
    await fill(first);
    assert.equal(await p.inputValue('#rtDevBase'),first[0]);
    assert.equal(await p.inputValue('#rtSitBase'),first[1]);
    await p.fill('#jUser','uat-fixture');
    await p.fill('#jToken','uat-fixture-token');
    await p.click('#btnSaveCred');
    await p.waitForSelector('#credState.b-ok');
    await p.fill('#sitCredUser','sit-fixture');
    await p.fill('#sitCredToken','sit-fixture-token');
    await p.click('#saveSitCred');
    await p.waitForSelector('#sitCredState.b-ok');
    assert.equal(requests.length,0);
    await p.evaluate(()=>rt[2].b='unsaved-qa-fixture');
    await p.click('#saveJenkinsTemplate');
    await p.waitForFunction(()=>!document.querySelector('#saveJenkinsTemplate').disabled);
    assert.deepEqual(library.tpls[0].releaseTrmJenkins,{
      dev:first[0], sit:first[1], uat:first[2], uatProbeJob:first[3], sitProbeJob:first[4]
    });
    assert.doesNotMatch(JSON.stringify(library),/fixture-token|uat-fixture|sit-fixture|unsaved-qa-fixture/);
    const different = await browser.newContext();
    try {
      const other = await different.newPage();
      await other.route('**/*', route=>{
        if (new URL(route.request().url()).pathname==='/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (route.request().url().endsWith('/api/session')) return route.fulfill({json:{templates:library,csrf:'other'}});
        return route.abort();
      });
      await other.goto('https://ged-qa.test/#settings');
      await other.waitForFunction(()=>document.querySelector('#jBase').value==='https://uat.example.test/');
      await other.evaluate(()=>accountLoad);
      assert.equal(await other.inputValue('#sitCredUser'),'');
      assert.equal(await other.inputValue('#jUser'),'');
    } finally { await different.close(); }
    await load();
    assert.deepEqual(await values(),first);
    assert.equal(await p.inputValue('#sitCredUser'),'sit-fixture');
    assert.equal(await p.inputValue('#jUser'),'uat-fixture');
    assert.equal(await p.inputValue('#jToken'),'');
    assert.equal(await p.inputValue('#sitCredToken'),'');
    await p.evaluate(async()=>{
      const entry=await browserAccount('get',accountKey('uat'));
      if ('token' in entry || 'user' in entry || entry.key.extractable) throw Error('Unexpected readable credentials');
    });
    await p.click('#btnProbeLast');
    await p.waitForFunction(()=>document.querySelector('#probeState').textContent.includes('#19'));
    await p.click('#probeSitBuild');
    await p.waitForFunction(()=>document.querySelector('#sitProbeState').textContent.includes('#22'));
    assert.deepEqual(requests.map(x=>[x.base,x.credential.user,x.job||x.jobs[0]]),[
      [first[2],'uat-fixture','UAT A'],[first[1],'sit-fixture','SIT A']
    ]);
    await assert.rejects(p.evaluate(()=>api('/api/last-build',{url:'https://other.example.test/job/Test'})),/Jenkins/);
    await p.evaluate(()=>api('/api/last-build',{url:uatJobUrl('Orders'),previous:true}));
    assert.equal(requests.at(-1).credential.user,'uat-fixture');
    assert.equal(requests.at(-1).previous,true);
    const second=first.map(v=>v.replace('example.test','other.test').replace(' A',' B'));
    await fill(second);
    assert.equal(await p.inputValue('#jUser'),'');
    assert.equal(await p.inputValue('#sitCredUser'),'');
    await p.click('[data-nav=templates]');
    await p.click('#btnSaveTpl');
    await p.check('input[name=sv][value=new]');
    await p.fill('#svName','Second');
    await p.click('#svSave');
    await p.waitForSelector('#scrim.on',{state:'hidden'});
    assert.equal(library.tpls.length,2);
    assert.deepEqual(library.tpls[1].releaseTrmJenkins,{
      dev:second[0],sit:second[1],uat:second[2],uatProbeJob:second[3],sitProbeJob:second[4]
    });
    await p.click('[data-tl="t1"]');
    await p.click('#mFoot .primary');
    await p.waitForSelector('#scrim.on',{state:'hidden'});
    assert.deepEqual(await values(),first);
    await p.waitForFunction(()=>document.querySelector('#jUser').value==='uat-fixture');
    await p.click('[data-nav=settings]');
    await p.click('#btnClearCred');
    await p.click('#mFoot .danger:last-child');
    await p.waitForFunction(()=>!document.querySelector('#jUser').value);
    await load();
    assert.equal(await p.inputValue('#jUser'),'');
    assert.equal(await p.inputValue('#sitCredUser'),'sit-fixture');
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
