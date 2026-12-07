const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function sitVersionGapJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const errors = [], results = [], calls = [];
  const versions = { Five: 5, Four: 6, One: 79, Zero: 10, Negative: 11 };
  let holdOnce = false, held, release, active = 0, maxActive = 0, recovered = false;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await fs.readFile(path.join(root, url.pathname === '/' ? 'app/index.html' : 'docs/ai-team/design/release-tool-design.html')) });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname === '/api/session') return json({ csrf: 'qa-memory', credSet: true, live: false, sitVersionCheck: true, sitVersionCheckVersion: 2, jenkinsBase: 'https://jenkins.example.test/job/' });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/sit-version') {
      const job = decodeURIComponent(new URL(route.request().postDataJSON().url).pathname.split('/').pop()).replace('UAT ', '');
      calls.push(job); active++; maxActive = Math.max(maxActive, active);
      try {
        if (holdOnce && job === 'Five') { holdOnce = false; held(); await new Promise(resolve => { release = resolve; }); }
        await new Promise(resolve => setTimeout(resolve, 30));
        return await json(job in versions || (job === 'Missing' && recovered) ? { ok: true, buildNumber: 30, sitVersion: versions[job] ?? 8 } : { ok: false, msg: '主控台未找到 description-setter 版本號' });
      } finally { active--; }
    }
    errors.push(url.pathname); return route.abort();
  });
  try {
    for (const kind of ['product', 'design']) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
      await page.evaluate(versions => {
        const names = [...Object.keys(versions), 'Missing', 'Empty'];
        rt = names.map(name => ({ a: 'DEV ' + name, b: '', c: 'N/A', d: 'SIT ' + name, e: name === 'Empty' ? '' : name === 'One' ? '80' : '10' }));
        su = names.map(name => ({ alias: name, sit: 'SIT ' + name, uat: 'UAT ' + name, wl: false, incl: true, uatNo: '30', rollbackNo: '29', p: null, scriptEnvs: {} }));
        names.forEach(name => { last['UAT ' + name] = { n:30, r:'SUCCESS', sitVersion:versions[name] }; });
        envs = [{ name: 'CN Farm1', url: 'https://jenkins.example.test/', wlL: '', vnL: '', wlS: '', vnS: '', rows: names.map((name, bind) => ({ incl:true, bind, group:'Service.Farm1', prod:name, wl:'', vn:'', remark:'', upload:'', sort:1, manual:'', noRb:false })) }];
        envIdx=0;
        OUT_ENVS.forEach((name, i) => { outSel[name] = { on:name === 'Farm1', sort:i }; });
        renderRt(); renderSu(); renderEnv(); renderOut();
        window.copied=[];
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.copied.push(text)}});
      }, versions);
      await page.locator('[data-nav="situat"]').click();
      await page.waitForFunction(() => [0,1,2,3,4,5].every(i => ['done','error'].includes(sitVersionStates.get(su[i])?.status)));
      const warnings = () => page.locator('#suGrid td.sit-gap').evaluateAll(cells => cells.map(c => +c.closest('tr').dataset.i));
      assert.deepEqual(await warnings(), [0,3,4]);
      assert.match(await page.locator('#suGrid tr[data-i="0"] [data-sit-version]').textContent(), /版本差距過大，請與開發確認/);
      assert.match(await page.locator('#suGrid tr[data-i="0"] [data-sit-version]').getAttribute('title'), /X=5；E=10；E − X=5/);
      assert.match(await page.locator('#suGrid tr[data-i="2"] [data-sit-version]').getAttribute('title'), /X=79；E=80；E − X=1/);
      assert.match(await page.locator('#suGrid tr[data-i="5"] [data-sit-version]').textContent(), /主控台/);
      assert.equal(await page.locator('#suGrid tr[data-i="6"] [data-sit-check]').textContent(), '');
      await page.locator('#suGrid').evaluate(table => { table.parentElement.scrollLeft=0; });
      await page.screenshot({ path:path.join(root,`docs/ai-team/qa/screenshots/sit-version-gap-${kind}.png`),animations:'disabled' });
      if (kind === 'product') {
        assert.equal(calls.length,6);
        assert.ok(maxActive <= 3);
        await page.locator('[data-nav="env"]').click();
        await page.locator('[data-nav="situat"]').click();
        assert.equal(calls.length,6,'Reuse a recent result rather than requerying on each render');
        const pending = new Promise(resolve => { held=resolve; }); holdOnce=true;
        await page.locator('#btnCheckSitVersion').click();
        await pending;
        await page.locator('[data-nav="releasetrm"]').click();
        await page.locator('#rtGrid tr[data-i="0"] [data-k="e"]').fill('7');
        await page.locator('[data-nav="situat"]').click();
        await page.waitForFunction(() => sitVersionStates.get(su[0])?.status === 'done');
        release();
        await page.waitForFunction(() => sitVersionActive === 0);
        assert.deepEqual(await warnings(),[3,4],'Late E=10 response must not override the new E=7 comparison');
        assert.match(await page.locator('#suGrid tr[data-i="0"] [data-sit-version]').getAttribute('title'), /E=7；E − X=2/);
        const count=calls.length;
        await page.evaluate(() => { sitVersionCheck=false; });
        await page.locator('#btnCheckSitVersion').click();
        assert.equal(calls.length,count);
        assert.match(await page.locator('#suGrid tr[data-i="0"] [data-sit-version]').getAttribute('title'), /重新啟動工具/);
        assert.match(await page.locator('#suGrid tr[data-i="0"] [data-sit-check]').textContent(), /尚未檢查/);
        await page.evaluate(() => { sitVersionCheck=true; });
        recovered=true;
        await page.locator('#btnCheckSitVersion').click();
        await page.waitForFunction(() => sitVersionActive === 0);
        assert.match(await page.locator('#suGrid tr[data-i="5"] [data-sit-version]').getAttribute('title'), /X=8；E=10；E − X=2/);
        assert.equal(await page.locator('#suGrid tr[data-i="5"] [data-sit-check]').textContent(), '', 'Retry clears an earlier failed check after a readable response');
        assert.equal(await page.evaluate(() => JSON.stringify(snapshot()).includes('sitVersionStates')),false);
      }
      await page.locator('[data-nav="output"]').click();
      for (const mode of ['V','W']) {
        await page.locator(`[data-mode="${mode}"]`).click();
        assert.equal(await page.locator('#btnCopyAll').isDisabled(),false);
        await page.locator('#btnCopyAll').click();
        const text=await page.evaluate(()=>window.copied.at(-1));
        assert.equal(text,await page.locator('#outPre').textContent());
        assert.match(text,/\| Five\|/); assert.match(text,/\| Zero\|/); assert.match(text,/\| Negative\|/); assert.match(text,/\| Missing\|/);
        assert.doesNotMatch(text,/版本差距|description-setter/);
        await page.locator('#btnCopyEach').click();
        await page.locator('[data-ce="Farm1"]').click();
        assert.equal(await page.evaluate(()=>window.copied.at(-1)),text);
        await page.locator('#mFoot button').click();
      }
      await page.evaluate(() => {
        rt = rt.slice(0,4).map((r,i) => ({...r,c:'release.lst',e:i===2?'80':'10'})); su=su.slice(0,4);
        su.forEach((r,i) => { r.alias=['未選環境','部分環境','全部環境','無對應環境'][i]; r.scriptEnvs=i===1 ? {Farm1:'release.lst'} : i===2 ? {Farm1:'release.lst',Farm2:'release.lst'} : {Obsolete:'release.lst'}; });
        const e=envs[0];
        envs=['CN Farm1','VN Farm1','CN Farm2'].map(name=>({...e,name,rows:e.rows.slice(0,3)}));
        envIdx=0; renderSu(); renderEnv();
      });
      await page.locator('[data-nav="situat"]').click();
      const color = i => page.locator(`[data-scr="${i}"]`).evaluate(b => getComputedStyle(b).backgroundColor);
      await page.waitForFunction(() => su.every(row => sitVersionStates.get(row)?.status === 'done'));
      assert.equal(await color(0),'rgb(185, 28, 28)');
      assert.equal(await color(1),'rgb(232, 180, 10)');
      assert.equal(await color(2),'rgb(21, 128, 61)');
      assert.equal(await color(3),'rgb(185, 28, 28)');
      assert.match(await page.locator('[data-scr="1"]').textContent(),/1 \/ 2/);
      assert.match(await page.locator('[data-scr="2"]').textContent(),/2 \/ 2/);
      await page.screenshot({path:path.join(root,`docs/ai-team/qa/screenshots/script-env-states-${kind}.png`),animations:'disabled'});
      await page.locator('[data-scr="0"]').click();
      await page.locator('[data-se="Farm1"]').check();
      await page.locator('#mFoot button').filter({hasText:'確定'}).click();
      assert.equal(await color(0),'rgb(232, 180, 10)');
      await page.locator('[data-scr="0"]').click();
      await page.locator('#seAll').click();
      await page.locator('#mFoot button').filter({hasText:'確定'}).click();
      assert.equal(await color(0),'rgb(21, 128, 61)');
      await page.locator('[data-scr="0"]').click();
      await page.locator('#seNone').click();
      await page.locator('#mFoot button').filter({hasText:'確定'}).click();
      assert.equal(await color(0),'rgb(185, 28, 28)');
      results.push({kind,thresholds:[5,4,1,0,-1],warningRows:'5, 0, -1',copyAllAndEach:'not blocked',failedCheck:'not treated as passed',staleResponse:kind==='product'?'passed':'covered in product',scriptEnvStates:'red/yellow/green and real selection changes passed'});
      await page.close();
    }
    assert.deepEqual(errors,[]);
    return {result:'passed',browser:browser.version(),results,externalRequests:0,maxConcurrent: maxActive};
  } finally { release?.(); await context.close(); }
};
