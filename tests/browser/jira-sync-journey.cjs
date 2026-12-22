const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

module.exports = async function jiraSyncJourney(browser, root) {
  const context = await browser.newContext({serviceWorkers:'block'});
  const header = {a:'DEV job', b:'DEV BUILD #', c:'Script List', d:'SIT job', e:'SIT BUILD #'};
  const job = {a:'DEV DB', b:'17', c:'one.sql\ntwo.sql', d:'SIT DB', e:'21 22'};
  const oldHeader = ['DEV job', '', 'Script List', 'SIT job', ''];
  const legacy = {id:'legacy', name:'舊模板', folder:'legacy', def:true,
    rt:[oldHeader, ['Build', '', 'N/A', 'Deploy', ''], oldHeader],
    su:[], envs:[{name:'CN Farm1', url:'', rows:[]}]};
  const library = { lastTplId:legacy.id, tpls:[legacy] };
  const source = 'https://jira.tc-gaming.co/jira/browse/TRM-43706';
  const token = randomUUID();
  let set = false, fail = false, expired = false, oldService = false;
  const errors = [];
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value:{
      writeText: async value => { window.copied = value; }
    } }));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.hostname, 'ged-qa.test');
      const json = (body, status = 200) => route.fulfill({json:body, status});
      switch (url.pathname) {
        case '/': return route.fulfill({path:path.join(root, 'app/index.html')});
        case '/design': return route.fulfill({path:path.join(root, 'docs/ai-team/design/release-tool-design.html')});
        case '/assets/ged-mark.svg': return route.fulfill({path:path.join(root, 'app/assets/ged-mark.svg')});
        case '/api/session': return json({ csrf:'test', jiraTokenSet:oldService ? undefined : set, templates:library, templateFiles:true });
        case '/api/templates':
        case '/api/templates/load': return json(library);
        case '/api/settings/jira-token': {
          const body = route.request().postDataJSON();
          if (body.clear) set = false;
          else { assert.equal(body.token, token); set = true; }
          return json({ set });
        }
        case '/api/jira/release-trm':
          assert.equal(oldService, false);
          assert.deepEqual(route.request().postDataJSON(), { source });
          if (!set) return json({ error:'請先到設定儲存 Jira Token。', code:'JIRA_TOKEN_MISSING' }, 400);
          if (expired) return json({ error:'Jira Token 無效或已過期。' }, 401);
          if (fail) return json({ error:'找不到表格' }, 422);
          return json({key:'TRM-43706', location:'工單描述', rt:[header, job]});
        default: return route.abort();
      }
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://ged-qa.test/');
    await page.waitForFunction(() => document.querySelector('#stMsg').textContent.includes('本機服務就緒'));
    await page.locator('[data-nav="templates"]').click();
    await page.locator('[data-tl="legacy"]').click();
    await page.locator('#mFoot').getByRole('button', {name:'載入模板'}).click();
    await page.locator('#scrim').waitFor({state:'hidden'});
    await page.locator('[data-nav="releasetrm"]').click();
    assert.deepEqual(await page.locator('#rtGrid .hdr [data-k=b]').allTextContents(), ['DEV BUILD #', 'DEV BUILD #']);
    assert.deepEqual(await page.locator('#rtGrid .hdr [data-k=e]').allTextContents(), ['SIT BUILD #', 'SIT BUILD #']);
    await page.locator('#btnCopyJira').click();
    const copied = await page.evaluate(() => window.copied.split('\n'));
    assert.equal(copied[0], '||DEV job||DEV BUILD #||Script List||SIT job||SIT BUILD #||');
    assert.equal(copied[2], copied[0]);
    const reopened = await page.evaluate(() => {
      const old = snapshot();
      old.rt = old.rt.map(row => isHeader(row) ? {...row, b:'', e:''} : row);
      applyDoc(old);
      return snapshot().rt.filter(isHeader);
    });
    assert.deepEqual(reopened, [header, header]);
    const guide = page.getByRole('alertdialog', {name:'尚未設定 Jira Token'});
    await page.locator('#jiraSrc').fill('');
    await page.locator('#btnSyncJira').click();
    await guide.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#btnSyncJira').evaluate(el => el === document.activeElement), true);
    await page.locator('#jiraSrc').fill(source);
    await page.locator('#btnSyncJira').click();
    const settingsButton = guide.getByRole('button', {name:'前往設定'});
    await guide.waitFor();
    assert.equal(await settingsButton.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.app').evaluate(el => el.inert), true);
    await guide.getByRole('button', {name:'稍後設定'}).click();
    assert.equal(await page.locator('#jiraSrc').inputValue(), source);
    assert.deepEqual(await page.evaluate(() => snapshot().rt.filter(isHeader)), reopened);
    await page.locator('#btnSyncJira').click();
    await settingsButton.click();
    assert.equal(await page.locator('#jiraToken').evaluate(el => el === document.activeElement), true);
    await page.locator('#jiraToken').fill(token);
    await page.locator('#btnSaveJiraToken').click();
    await page.waitForFunction(() => document.querySelector('#jiraTokenState').textContent === '已設定');
    assert.equal(await page.locator('#jiraToken').inputValue(), '');
    assert.ok(!(await page.evaluate(() => JSON.stringify(snapshot()))).includes(token));
    await page.locator('[data-nav="releasetrm"]').click();
    const original = await page.locator('#rtGrid tbody').innerText();
    expired = true;
    await page.locator('#btnSyncJira').click();
    await page.getByRole('alertdialog', {name:'Jira Token 無效或已過期'}).getByRole('button', {name:'稍後設定'}).click();
    assert.equal(await page.locator('#rtGrid tbody').innerText(), original);
    expired = false;
    fail = true;
    await page.locator('#btnSyncJira').click();
    await page.waitForFunction(() => document.querySelector('#jiraSyncStatus').textContent === '找不到表格');
    assert.equal(await page.locator('#rtGrid tbody').innerText(), original);
    fail = false;
    await page.locator('#btnSyncJira').click();
    await page.locator('#mFoot').getByRole('button', {name:'取消'}).click();
    assert.equal(await page.locator('#rtGrid tbody').innerText(), original);
    await page.locator('#btnSyncJira').click();
    await page.locator('#mFoot').getByRole('button', {name:'套用表格'}).click();
    assert.deepEqual(await page.evaluate(() => snapshot().rt), [header, {...job,c:'one.sql,two.sql'}]);
    assert.equal(await page.locator('#rtGrid tr').last().locator('[data-f]').evaluate(cell => cell.firstChild.textContent), '22');
    await page.locator('[data-nav="settings"]').click();
    await page.locator('#btnClearJiraToken').click();
    await page.locator('#mFoot').getByRole('button', {name:'清除'}).click();
    await page.waitForFunction(() => document.querySelector('#jiraTokenState').textContent === '尚未設定');
    const design = await context.newPage();
    design.on('pageerror', e => errors.push(e.message));
    await design.goto('http://ged-qa.test/design');
    await design.locator('#btnSyncJira').click();
    await design.locator('#mFoot').getByRole('button', {name:'套用表格'}).click();
    assert.ok((await design.locator('#jiraSyncStatus').textContent()).includes('設計稿示範'));
    await design.locator('[data-nav="settings"]').click();
    await design.locator('#btnClearJiraToken').click();
    await design.locator('#mFoot').getByRole('button', {name:'清除'}).click();
    await design.locator('[data-nav="releasetrm"]').click();
    await design.locator('#btnSyncJira').click();
    await design.getByRole('alertdialog', {name:'尚未設定 Jira Token'}).getByRole('button', {name:'前往設定'}).click();
    assert.equal(await design.locator('#jiraToken').evaluate(el => el === document.activeElement), true);
    oldService = true;
    const old = await context.newPage();
    old.on('pageerror', e => errors.push(e.message));
    await old.goto('http://ged-qa.test/');
    await old.waitForFunction(() => document.querySelector('#stMsg').textContent.includes('本機服務就緒'));
    await old.locator('#btnSyncJira').click();
    await old.getByRole('alertdialog', {name:'請重新啟動本機服務以啟用 Jira'}).getByRole('button', {name:'前往設定'}).click();
    assert.equal(await old.locator('#btnSaveJiraToken').isDisabled(), true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
