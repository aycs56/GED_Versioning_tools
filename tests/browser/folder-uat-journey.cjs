const assert = require('node:assert/strict');
const path = require('node:path');

// Serve the actual UI with synthetic API replies. Never forward a request to a live service.
module.exports = async function folderUatJourney(browser, root, extraRows = []) {
  const context = await browser.newContext({viewport:{width:1600,height:950},serviceWorkers:'block'});
  const base = 'https://uat.example.test/jenkins/';
  const pair = 'Central-Upload/RGS GAC UI Upload;Central/RGS GAC UI Deployment';
  const upload = 'GME/GME Service Upload';
  const url = base+'job/Central-Upload/job/RGS%20GAC%20UI%20Upload';
  const jobs = [pair,upload,'Legacy job','Bad/Upload;Bad/Deployment',pair.split(';')[0]];
  const fixture = {
    rt:jobs.map((_,i)=>({a:'DEV '+i,b:'1',c:i===2?'release.lst':'N/A',d:'SIT '+i,e:String(54+i)})),
    su:jobs.map((uat,i)=>({uat,alias:i===2?'Legacy':'',sit:'SIT '+i,scriptEnvs:{}})),
    envs:[{name:'CN Farm1',url:'',rows:[]}]
  };
  const reads = [], pushes = [], errors = [];
  let saved;
  try {
    await context.route('**/*', async route => {
      const req = route.request(), target = new URL(req.url());
      const json = (data,status=200) => route.fulfill({json:data,status});
      if (target.hostname === 'ged-qa.test') {
        if (target.pathname === '/') return route.fulfill({path:path.join(root,'app/index.html')});
        if (target.pathname.endsWith('/ged-mark.svg')) return route.fulfill({path:path.join(root,'app/assets/ged-mark.svg')});
        if (target.pathname === '/api/session') return json({csrf:'fixture',live:false,folderUat:true,jenkinsBase:base});
        if (target.pathname === '/api/templates') return json(saved=req.postDataJSON());
        if (target.pathname === '/api/last-build') {
          const {job,url,previous,probe} = req.postDataJSON();
          reads.push({job,url,previous,probe});
          if (job?.startsWith('Bad/')) return json({ok:false,msg:'Deployment 查詢失敗'},404);
          if (job?.includes(';')) return json({ok:true,number:12,previousNumber:9,deploymentNumber:3,msg:'最新建置 #12;3'});
          if (job) return json({ok:true,number:27,previousNumber:22,msg:'最新建置 #27'});
          return json({ok:true,number:16,previousNumber:13,msg:'最新建置 #16'});
        }
        if (target.pathname === '/api/push') {
          const {credential,...body} = req.postDataJSON();
          pushes.push(body);
          if (body.job?.startsWith('Bad/')) return json({ok:false,msg:'Upload #7 已成功，Deployment 失敗'},502);
          if (body.job?.includes(';')) return json({ok:true,newBuild:12,deploymentNumber:3,rollback:9,msg:'成功'});
          return json({ok:true,newBuild:27,rollback:22,msg:'成功'});
        }
      }
      errors.push(target.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror', err => errors.push(err.message));
    await page.goto('https://ged-qa.test/');
    await page.waitForFunction(()=>document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    await require('./jenkins-fixture.cjs')(page);
    await page.click('[data-nav=settings]');
    await page.evaluate(()=>{ folderUatAvailable=false; });
    await page.fill('#jProbeJob', pair);
    await page.click('#btnProbeLast');
    await page.waitForFunction(()=>document.querySelector('#probeState').textContent.includes('重啟'));
    assert.equal(reads.length,0);
    await page.evaluate(()=>{ folderUatAvailable=true; });
    for (const [job,expected] of [[upload,'#27'],[pair,'#12;3']]) {
      await page.fill('#jProbeJob', job);
      await page.click('#btnProbeLast');
      await page.waitForFunction(n => document.querySelector('#probeState').textContent.includes(n),expected);
      assert.equal(reads.at(-1).probe,true);
      assert.equal(reads.at(-1).job,job);
    }
    await page.click('#saveJenkinsTemplate');
    await page.waitForFunction(()=>!document.querySelector('#saveJenkinsTemplate').disabled);
    assert.ok(saved.tpls.some(t=>t.releaseTrmJenkins?.uatProbeJob===pair));
    const load = data => page.evaluate(d=>applyDoc(d),data);
    const row = i => page.locator('#suGrid tr[data-i="'+i+'"]');
    const values = () => page.evaluate(()=>su.map(r=>[uatNoOf(r),rollbackNoOf(r)]));
    const fill = async () => {
      await page.click('#btnFillCurrentUat');
      await page.waitForFunction(()=>!document.querySelector('#btnFillCurrentUat').disabled);
    };
    await load(fixture);
    await page.click('[data-nav=situat]');
    assert.equal(await row(0).locator('.uat-links a').getAttribute('href'),url);
    await row(0).locator('[data-f=uatNo]').fill('10;6');
    await row(0).locator('[data-f=uatNo]').press('Enter');
    await page.waitForFunction(()=>su[0].rollbackNo==='13');
    assert.equal(reads.at(-1).url,url);
    assert.equal(reads.at(-1).previous,true);
    assert.equal(await row(0).locator('[data-f=uatNo]').getAttribute('aria-invalid'),'true');
    await page.evaluate(()=>{su[3].uatNo='8;2'; su[3].rollbackNo='6'; renderSu();});
    await fill();
    assert.deepEqual(await values(),[['12;3','9'],['27','22'],['16','13'],['8;2','6'],['27','22']]);
    assert.match(await page.innerText('#fillUatStatus'),/保留原值/);
    assert.equal(await row(0).locator('[data-f=uatNo]').inputValue(),'12;3');
    assert.equal(await row(0).locator('[data-rollback]').innerText(),'9');
    assert.equal(await row(0).locator('[data-f=uatNo]').getAttribute('aria-invalid'),'false');
    await load(fixture);
    await row(0).locator('[data-push]').click();
    await page.waitForSelector('#confirmPush');
    const summary = await page.innerText('#mBody');
    for (const expected of ['SIT_BUILD_NUMBER=54','SIT_JOB_NAME=SIT 0','UPLOAD_JOB_NAME=Central-Upload/RGS GAC UI Upload',
      'CI_BUILD_NUMBER=',url+'/buildWithParameters','/job/Central/job/RGS%20GAC%20UI%20Deployment/buildWithParameters']) {
      assert.ok(summary.includes(expected),expected);
    }
    await page.getByRole('button',{name:'取消',exact:true}).click();
    await page.click('#btnPushAll');
    await page.waitForSelector('#btnStartPushAll');
    await page.keyboard.press('Escape');
    assert.deepEqual(pushes,[]);
    await row(0).locator('[data-push]').click();
    await page.click('#confirmPush');
    await page.waitForFunction(()=>su[0].uatNo==='12;3');
    assert.deepEqual(pushes[0],{base:base+'job/',job:pair,sitJob:'SIT 0',buildNumber:'54',simulate:'live'});
    assert.deepEqual((await values())[0],['12;3','9']);
    await load(fixture);
    await page.click('#btnPushAll');
    await page.click('#btnStartPushAll');
    await page.waitForSelector('[data-screen=S09c-push-all-result]');
    assert.match(await page.innerText('#mBody'),/Upload #7.*Deployment/);
    assert.deepEqual(pushes.slice(1).map(p=>p.job||p.url),[pair,upload,base+'job/Legacy%20job',jobs[3],jobs[4]]);
    assert.deepEqual(pushes[3],{url:base+'job/Legacy%20job',buildNumber:'56',listFile:'release.lst',simulate:'live'});
    assert.deepEqual(await values(),[['12;3','9'],['27','22'],['27','22'],['',''],['27','22']]);
    await page.keyboard.press('Escape');
    await load(await page.evaluate(()=>snapshot()));
    assert.deepEqual((await values())[0],['12;3','9']);
    assert.equal(await page.evaluate(()=>su[0].p.uat),'12;3');
    if (extraRows.length) {
      await load({su:extraRows,rt:extraRows.map((r,i)=>({a:'DEV '+i,c:'N/A',d:r.sit,e:'54'})),envs:fixture.envs});
      assert.equal(await page.locator('#btnPushAll').isEnabled(),true);
      await fill();
      assert.deepEqual(await values(),extraRows.map(r=>r.uat.includes(';') ? ['12;3','9'] : ['27','22']));
    }
    await page.click('[data-nav=machine]');
    await page.fill('#machine [name=a]','DEV New');
    await page.fill('#machine [name=d]','SIT New');
    await page.click('#machineNext');
    await page.fill('#machine [name=alias]','');
    await page.fill('#machine [name=uat]','Legacy');
    await page.click('#machineNext');
    assert.match(await page.innerText('#machineError'),/別稱/);
    await page.fill('#machine [name=uat]','Team/New Upload');
    assert.ok(!await page.locator('#machine [name=alias]').evaluate(el=>el.required));
    await page.click('#machineNext');
    assert.match(await page.innerText('#machinePane'),/SIT New/);
    await page.click('#machineNext');
    assert.match(await page.innerText('#machineResult'),/SIT New/);
    assert.equal(await page.evaluate(()=>su.at(-1).alias),'');
    assert.deepEqual(errors,[]);
  } finally {
    await context.close();
  }
};
