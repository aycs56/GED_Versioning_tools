const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function googleTemplateJourney(browser, root) {
  const context = await browser.newContext({serviceWorkers:'block'});
  const url = 'https://sheet.example.test/jenkins/';
  const local = 'https://old.example.test/';
  let library, reads = 0;
  const errors = [];
  const env = {name:'CN Farm1', url, wlL:'WL', vnL:'VN', wlS:'WL', vnS:'VN', rows:[]};
  await context.route('**/*', route => {
    const request = new URL(route.request().url());
    assert.equal(request.hostname, 'ged-qa.test');
    const resource = request.pathname;
    if (resource === '/') return route.fulfill({path:path.join(root, 'app/index.html')});
    if (resource.endsWith('.svg')) return route.fulfill({path:path.join(root, 'app/assets/ged-mark.svg')});
    if (resource === '/api/session') return route.fulfill({json:{
      csrf:'fixture', templateFiles:true, tplDir:'C:\\fixture\\templates', templates:library,
      environmentSettings:{'CN Farm1':{url:local}}, officialHosts:{envAp:{Farm1:local}}
    }});
    if (resource === '/assets/google-sheet-default.local.json') {
      reads++;
      return route.fulfill({json:{updated:'2026-12-07',rt:[['DEV job','DEV BUILD #','','SIT job','SIT BUILD #']],
        su:[{alias:'svc', sit:'SIT svc', uat:'UAT svc',wl:false}],envs:[env,{...env, name:'VN FarmS1', url:'s1 jenkins ap url'}]}});
    }
    if (resource === '/api/templates') {
      library = route.request().postDataJSON(); return route.fulfill({json:library});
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
    await open('本機服務就緒');
    assert.equal(await field.inputValue(), diskUrl);
    assert.equal(reads, 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
