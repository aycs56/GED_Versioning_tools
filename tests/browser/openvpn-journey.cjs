const assert = require('node:assert/strict');

// Only run against a disposable copy with empty version history and an isolated APPDATA.
module.exports = async function openVpnJourney(browser, { home, remote, password }) {
  const host = await browser.newContext();
  const guest = await browser.newContext({
    httpCredentials: { username: 'ged', password, origin: new URL(remote).origin },
    viewport: {width:1440, height:960}
  });
  const errors = [];
  try {
    const history = await (await host.request.get(home + 'api/history')).json();
    assert.deepEqual(history.files, []);
    assert.match(history.directory, /[\\/]\.playwright-cli[\\/]vpn-qa[\\/]/);
    const anonymous = await host.request.get(remote);
    assert.equal(anonymous.status(), 401);
    const local = await host.newPage();
    local.setDefaultTimeout(8000);
    await local.goto(home);
    await local.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    assert.equal(await local.locator('#btnSyncJira').isEnabled(), true);
    const page = await guest.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400 && r.status() !== 401) errors.push([new URL(r.url()).pathname, r.status()]);
    });
    await page.goto(remote);
    await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('OpenVPN 共用就緒'));
    assert.ok((await page.locator('#statusBar').textContent()).includes(new URL(remote).host));
    assert.equal(await page.evaluate(() => isSecureContext), false);
    for (const id of ['btnSyncJira','btnPushAll','btnFillCurrentUat','jToken','sitCredToken','jiraToken']) {
      assert.ok(await page.locator('#' + id).isDisabled(), id);
    }
    await page.locator('#jiraSrc').fill('TRM-901');
    await page.locator('[data-nav="output"]').click();
    await page.locator('[data-otab="trm"]').click();
    await page.locator('#trmAdd').click();
    assert.ok(await page.locator('[data-submit]').last().isDisabled());
    await page.locator('[data-otab="templates"]').click();
    await page.locator('#tcgTickets').fill('TCG-901');
    // Observe the fallback copy text without modifying the operator's clipboard.
    await page.evaluate(() => {
      document.execCommand = action => {
        if (action !== 'copy') return false;
        window.copied = document.activeElement.value;
        return true;
      };
    });
    await page.locator('[data-copytpl="tplApprove"]').click();
    assert.match(await page.evaluate(() => window.copied), /TCG-901/);

    const save = async overwrite => {
      await page.locator('[data-act="save"]').click();
      await page.locator('#saveName').fill('VPN-test');
      await page.locator('#historySave').click();
      if (overwrite) await page.getByRole('button',{name:'確認覆蓋',exact:true}).click();
      await page.locator('#scrim').waitFor({state:'hidden'});
    };
    await save(false);
    await page.locator('[data-nav="releasetrm"]').click();
    await page.locator('#jiraSrc').fill('TRM-902');
    await save(true);
    for (const reader of [local, page]) {
      await reader.locator('[data-act="open"]').click();
      await reader.locator('#historySelect').fill('VPN-test');
      await reader.locator('#historyOptions [role="option"]').click();
      await reader.locator('#historyOpen').click();
      const confirm = reader.getByRole('button',{name:'取代並開啟',exact:true});
      if (await confirm.isVisible()) await confirm.click();
      await reader.locator('#scrim').waitFor({state:'hidden'});
      assert.equal(await reader.locator('#jiraSrc').inputValue(),'TRM-902');
      assert.equal(await reader.locator('#tcgTickets').inputValue(),'TCG-901');
      await reader.locator('[data-nav="output"]').click();
      await reader.locator('[data-otab="trm"]').click();
      assert.equal(await reader.locator('[data-ticket]').count(), 2);
    }

    await page.locator('[data-nav="templates"]').click();
    assert.ok(await page.locator('[data-tf]').first().isDisabled());
    await page.locator('#btnSaveTpl').click();
    await page.locator('input[name="sv"][value="new"]').check();
    await page.locator('#svName').fill('VPN 模板');
    await page.locator('#svSave').click();
    await page.locator('#scrim').waitFor({state:'hidden'});
    for (const reader of [local, page]) {
      await reader.reload();
      await reader.waitForFunction(() => document.querySelector('#stMsg').textContent.includes('就緒　'));
      await reader.locator('[data-nav="templates"]').click();
      const item = reader.locator('.tpl-item').filter({hasText:'VPN 模板'});
      assert.equal(await item.locator('[data-tx]').isDisabled(), reader === page);
      await item.locator('[data-tl]').click();
      await reader.locator('#mFoot .primary').click();
      await reader.locator('#scrim').waitFor({state:'hidden'});
      assert.ok(await item.locator('.b-info').count() > 0);
    }
    assert.deepEqual(errors, []);
  } finally {
    await guest.close();
    await host.close();
  }
};
