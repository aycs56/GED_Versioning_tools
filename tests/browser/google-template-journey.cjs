const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function googleTemplateJourney(browser, root) {
  const context = await browser.newContext({serviceWorkers:'block'});
  const url = 'https://sheet.example.test/jenkins/';
  const local = 'https://old.example.test/';
  const sheetSource = 'https://docs.google.com/spreadsheets/d/1ILvQp1aTp-xJlAZqD-RqLHQvsdjwhl6-GTfcgrnMBCg/edit?gid=1213934080#gid=1213934080';
  let library, reads = 0;
  let importMode = 'denied', importRequests = 0, saveRequests = 0, failSave = false;
  const refreshedUrl = 'https://new-sheet.example.test/jenkins/';
  const errors = [];
  const env = {name:'CN Farm1', url, wlL:'WL', vnL:'VN', wlS:'WL', vnS:'VN', rows:[]};
  await context.route('**/*', route => {
    const request = new URL(route.request().url());
    if (request.href.split('#')[0] === sheetSource.split('#')[0]) {
      return route.fulfill({contentType:'text/html', body:'<title>Template source</title>'});
    }
    assert.equal(request.hostname, 'ged-qa.test');
    const resource = request.pathname;
    if (resource === '/') return route.fulfill({path:path.join(root, 'app/index.html')});
    if (resource.endsWith('.svg')) return route.fulfill({path:path.join(root, 'app/assets/ged-mark.svg')});
    if (resource === '/api/session') return route.fulfill({json:{
      csrf:'fixture', templateFiles:true, googleSheetUrlImport:true, tplDir:'C:\\fixture\\templates', templates:library,
      environmentSettings:{'CN Farm1':{url:local}}, officialHosts:{envAp:{Farm1:local}}
    }});
    if (resource === '/assets/google-sheet-default.local.json') {
      reads++;
      return route.fulfill({json:{updated:'2026-12-07',rt:[
        ['DEV job','DEV BUILD #','Script List','SIT job','SIT BUILD #'],
        ['DEV svc','','old.lst','SIT svc',''], ['DEV app','','N/A','SIT app','']],
        su:[{alias:'svc', sit:'SIT svc', uat:'UAT svc',wl:false}],envs:[env,{...env, name:'VN FarmS1', url:'s1 jenkins ap url'}]}});
    }
    if (resource === '/api/templates') {
      saveRequests++;
      if (failSave) return route.fulfill({status:409, json:{error:'模板庫已在其他視窗更新'}});
      library = route.request().postDataJSON(); return route.fulfill({json:library});
    }
    if (resource === '/api/import') {
      importRequests++;
      assert.deepEqual(route.request().postDataJSON(), {google:true});
      if (importMode === 'denied') return route.fulfill({status:400, json:{ok:false, error:'請確認分享權限'}});
      return route.fulfill({json:{ok:true,
        rt:importMode === 'incomplete' ? [] : [
          {a:'DEV job', b:'DEV BUILD #', c:'Script List', d:'SIT job', e:'SIT BUILD #'},
          {a:'DEV updated', b:'99', c:'N/A', d:'SIT updated', e:'101'}
        ],
        su:[{alias:'updated', sit:'SIT updated', uat:'UAT updated', wl:true, uatNo:'102', p:{uat:102}, scriptEnvs:{Farm1:'script'}}],
        envs:[{...env, url:refreshedUrl, rows:[{bind:0, group:'', prod:'PROD updated', wl:'', vn:'', remark:'', sort:1, upload:'', manual:''}]}]
      }});
    }
    if (resource === '/api/templates/load') {
      assert.equal(route.request().postDataJSON().id, 't1');
      return route.fulfill({json:library});
    }
    throw new Error(resource);
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const open = async label => {
      await page.goto('http://ged-qa.test/');
      await page.waitForFunction(text => document.querySelector('#stMsg').textContent.includes(text), label);
      await page.locator('[data-nav="env"]').click();
    };
    const field = page.locator('[data-es="url"]');
    await open('本機服務就緒');
    const scripts = () => page.locator('#rtGrid tbody [data-k=c]').allTextContents();
    assert.deepEqual(await scripts(), ['Script List', '', 'N/A']);
    assert.equal(await field.inputValue(), url);
    assert.equal(library.tpls.find(x => x.id === 't1').envs[0].url, url);
    await page.locator('#envList button').filter({hasText:'VN FarmS1'}).click();
    assert.equal(await field.inputValue(), 's1 jenkins ap url');
    await field.fill('workspace edit');
    // The selected file changed after the page had already cached its template list.
    const diskUrl = 'https://changed-on-disk.example.test/';
    library.tpls.find(x => x.id === 't1').envs[0].url = diskUrl;
    await page.locator('[data-nav="templates"]').click();
    await page.locator('[data-tl="t1"]').click();
    await page.locator('#mFoot').getByRole('button', {name:'載入模板'}).click();
    await page.locator('#scrim').waitFor({state:'hidden'});
    await page.locator('[data-nav="env"]').click();
    assert.equal(await field.inputValue(), diskUrl);
    assert.deepEqual(await scripts(), ['Script List', '', 'N/A']);
    assert.equal(library.tpls.find(x => x.id === 't1').rt[1][2], 'old.lst');
    await open('本機服務就緒');
    assert.equal(await field.inputValue(), diskUrl);
    assert.equal(reads, 1);

    await field.fill('unsaved workspace URL');
    await page.locator('[data-nav="templates"]').click();
    const googleRow = page.locator('.tpl-item').filter({hasText:'Google Sheet 整包預設'});
    const button = googleRow.getByRole('button', {name:'從 Google Sheet模板 更新', exact:true});
    assert.equal(await page.getByRole('button', {name:'從 Google Sheet模板 更新', exact:true}).count(), 1);
    const sourceLink = googleRow.getByRole('link', {name:'開啟 Google Sheet模板來源', exact:true});
    assert.equal(await sourceLink.getAttribute('href'), sheetSource);
    assert.equal(await page.getByRole('link', {name:'開啟 Google Sheet模板來源', exact:true}).count(), 1);
    const before = structuredClone(library);
    const savesBefore = saveRequests;
    const [sourcePage] = await Promise.all([page.waitForEvent('popup'), sourceLink.click()]);
    await sourcePage.waitForURL(sheetSource);
    await sourcePage.close();
    assert.equal(importRequests, 0);
    assert.equal(saveRequests, savesBefore);
    const waitForMessage = message => page.waitForFunction(text => document.querySelector('#toast').textContent.includes(text), message);
    await button.click();
    await waitForMessage('請確認分享權限');
    assert.deepEqual(library, before);
    assert.equal(saveRequests, savesBefore);

    importMode = 'incomplete';
    await button.click();
    await waitForMessage('資料不完整');
    assert.deepEqual(library, before);
    assert.equal(saveRequests, savesBefore);

    importMode = 'complete';
    failSave = true;
    await button.click();
    await waitForMessage('模板庫已在其他視窗更新');
    assert.deepEqual(library, before);
    failSave = false;
    await button.click();
    await waitForMessage('已更新並儲存');
    assert.equal(importRequests, 4);
    assert.equal(saveRequests, savesBefore + 2);
    assert.equal(library.lastTplId, before.lastTplId);
    assert.deepEqual(library.tpls.filter(x => x.id !== 't1'), before.tpls.filter(x => x.id !== 't1'));
    const updated = library.tpls.find(x => x.id === 't1');
    assert.deepEqual(updated.rt, [
      ['DEV job', 'DEV BUILD #', 'Script List', 'SIT job', 'SIT BUILD #'],
      ['DEV updated', '', 'N/A', 'SIT updated', '']
    ]);
    assert.deepEqual(updated.su, [{alias:'updated', sit:'SIT updated', uat:'UAT updated', wl:true}]);
    assert.equal(updated.envs[0].url, refreshedUrl);
    assert.match(updated.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(updated.snapshotDate, updated.updated);

    await page.locator('[data-nav="env"]').click();
    assert.equal(await field.inputValue(), 'unsaved workspace URL');
    await open('本機服務就緒');
    assert.equal(await field.inputValue(), refreshedUrl);
    assert.equal(reads, 1, 'restart uses the saved template instead of the old offline seed');
    assert.equal(importRequests, 4, 'loading the saved template does not download Google Sheet');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
