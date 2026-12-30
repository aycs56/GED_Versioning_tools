const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = async function workspaceSettingsJourney(browser, root) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const directory = 'C:\\fixture\\version history';
  const fileName = 'TRM-settings-fixture.gedrel';
  const errors = [];
  let releaseTrmJenkins, templates, savedDoc;
  const environmentSettings = {};
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.fixtureClipboard = value; } } });
  });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, json: body });
    if (url.hostname !== 'ged-qa.test') { errors.push(url.href); return route.abort(); }
    if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'app/index.html') });
    if (url.pathname.endsWith('/ged-mark.svg')) return route.fulfill({ path: path.join(root, 'app/assets/ged-mark.svg') });
    if (url.pathname === '/api/session') return json({ csrf: 'fixture', historyDir: directory, jiraDraftTemplates:true, releaseTrmJenkins, environmentSettings, templates });
    if (url.pathname === '/api/release-trm/sit-builds') return json({ builds: route.request().postDataJSON().jobs.map(job => ({job, number: 22})) });
    if (url.pathname === '/api/settings/environment') {
      const { name, ...settings } = route.request().postDataJSON();
      environmentSettings[name] = settings;
      return json({ ok: true });
    }
    if (url.pathname === '/api/templates') return json(templates = route.request().postDataJSON());
    if (url.pathname === '/api/history') return json({ directory, files: savedDoc ? [{ name: fileName }] : [] });
    if (url.pathname === '/api/save') {
      const { name, doc } = route.request().postDataJSON();
      assert.equal(name, fileName);
      savedDoc = doc;
      return json({ path: directory + '\\' + name });
    }
    if (url.pathname === '/api/open') return json({ path: directory + '\\' + fileName, doc: savedDoc });
    errors.push(url.pathname);
    return route.abort();
  });

  try {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const go = screen => page.locator(`[data-nav="${screen}"]`).click();
    const open = async () => {
      await page.goto('https://ged-qa.test/');
      await page.waitForFunction(() => document.querySelector('#stMsg').textContent.startsWith('本機服務就緒'));
    };
    const envName = 'CN Farm1';
    const chooseEnv = name => page.locator('#envList button').filter({ has: page.getByText(name, { exact: true }) }).click();
    const dev = page.locator('#rtDevBase'), sit = page.locator('#rtSitBase');
    const envFields = () => page.locator('#envSettings [data-es]');
    const envValues = () => envFields().evaluateAll(inputs => Object.fromEntries(inputs.map(input => [input.dataset.es, input.value])));
    const setEnvironment = async values => {
      for (const [key, value] of Object.entries(values)) await page.locator(`[data-es="${key}"]`).fill(value);
    };

    await open();
    assert.equal(await dev.inputValue(), 'https://dev-jenkins01.tc168.cloud/');
    assert.equal(await sit.inputValue(), 'https://dev-jenkins01.tc168.cloud/');
    const localBases = { dev: 'https://dev.example.test/', sit: 'https://sit.example.test/job/team/job/' };
    assert.equal(await sit.evaluate(input => input.readOnly), true);
    await go('settings');
    await page.locator('#sitCredBase').fill(localBases.sit);
    await go('releasetrm');
    await dev.fill(localBases.dev);
    await page.locator('#btnCopyJira').click();
    const copied = await page.evaluate(() => window.fixtureClipboard);
    assert.match(copied, /https:\/\/dev\.example\.test\/job\/DEV-025%20Draw/);
    assert.match(copied, /https:\/\/sit\.example\.test\/job\/team\/job\/SIT%20-%2020/);
    assert.equal(releaseTrmJenkins, undefined);
    await dev.fill('invalid');
    await page.locator('#btnCopyJira').click();
    assert.equal(await page.evaluate(() => window.fixtureClipboard), copied);
    assert.equal(await dev.evaluate(input => !input.validity.valid && document.activeElement === input), true);
    await dev.fill(localBases.dev);
    await page.locator('#rtSaveJobBases.primary').click();
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Jenkins'));
    assert.equal(releaseTrmJenkins,undefined);
    assert.deepEqual(templates.tpls[0].releaseTrmJenkins,await page.evaluate(()=>readTemplateJenkins()));

    await go('env');
    await chooseEnv(envName);
    const original = await envValues();
    await chooseEnv('VN Farm1');
    const neighboring = await envValues();
    await chooseEnv(envName);
    const localEnv = { url: 'operator Jenkins shortcut', wlL: 'local general', vnL: 'local VN', wlS: 'local independent', vnS: '' };
    await setEnvironment(localEnv);
    await page.locator('[data-save-env-settings].primary').click();
    await page.getByText('已儲存 CN Farm1 的設定', { exact: true }).waitFor();
    assert.deepEqual(environmentSettings, { [envName]: localEnv });

    await open();
    assert.equal(await dev.inputValue(), localBases.dev);
    assert.equal(await sit.inputValue(), localBases.sit);
    await go('env');
    await chooseEnv(envName);
    assert.deepEqual(await envValues(), localEnv);
    await chooseEnv('VN Farm1');
    assert.deepEqual(await envValues(), neighboring);

    const snapshotBases = { dev: 'https://saved-dev.example.test/', sit: localBases.sit };
    const snapshotEnv = { url: 'https://snapshot-env.example.test/', wlL: 'saved general', vnL: 'saved VN', wlS: 'saved separate', vnS: 'saved separate VN' };
    await go('releasetrm');
    await dev.fill(snapshotBases.dev);
    await go('env');
    await chooseEnv(envName);
    await setEnvironment(snapshotEnv);
    await page.locator('[data-act="save"]').click();
    await page.locator('[data-screen="S08-save"][data-state="ready"]').waitFor();
    await page.locator('#saveName').fill('TRM-settings-fixture');
    await page.locator('#historySave').click();
    await page.locator('#scrim').waitFor({ state: 'hidden' });
    assert.deepEqual(savedDoc.releaseTrmJenkins, snapshotBases);
    const capturedSettings = env => Object.fromEntries(Object.keys(snapshotEnv).map(key => [key, env[key]]));
    assert.deepEqual(capturedSettings(savedDoc.envs.find(env => env.name === envName)), snapshotEnv);

    await go('templates');
    await page.locator('#btnSaveTpl').click();
    await page.locator('input[name="sv"][value="new"]').check();
    await page.locator('#svName').fill('Workspace Settings Fixture');
    await page.locator('#svSave').click();
    await page.locator('#scrim').waitFor({ state: 'hidden' });
    const savedTemplate = templates.tpls.find(item => item.name === 'Workspace Settings Fixture');
    assert.deepEqual(savedTemplate.releaseTrmJenkins, await page.evaluate(()=>readTemplateJenkins()));
    // Simulate a historical file and template from another SIT installation.
    savedDoc.releaseTrmJenkins.sit = 'https://old.example.test/';
    savedTemplate.releaseTrmJenkins.sit = 'https://old.example.test/';
    await page.evaluate(t=>{tplById(t.id).releaseTrmJenkins=t.releaseTrmJenkins;}, savedTemplate);
    assert.deepEqual(capturedSettings(savedTemplate.envs.find(env => env.name === envName)), snapshotEnv);
    const loadTemplate = async id => {
      await go('templates');
      await page.locator(`[data-tl="${id}"]`).click();
      await page.locator('#mFoot').getByRole('button', { name: '載入模板', exact: true }).click();
    };
    await loadTemplate('t1');
    await go('env');
    assert.deepEqual(await envValues(), original);
    await loadTemplate(savedTemplate.id);
    await go('releasetrm');
    assert.equal(await dev.inputValue(), snapshotBases.dev);
    assert.equal(await sit.inputValue(),savedTemplate.releaseTrmJenkins.sit);
    await go('env');
    assert.deepEqual(await envValues(), snapshotEnv);

    await setEnvironment(localEnv);
    await page.locator('[data-act="open"]').click();
    await page.locator('[data-screen="S08-open"][data-state="ready"]').waitFor();
    await page.locator('#historySelect').fill(fileName);
    await page.locator('#historyOptions [role="option"]').click();
    await page.locator('#historyOpen').click();
    await page.getByRole('button', { name: '取代並開啟' }).click();
    await page.locator('#scrim').waitFor({ state: 'hidden' });
    assert.deepEqual(await envValues(), snapshotEnv);
    await go('releasetrm');
    assert.equal(await dev.inputValue(), snapshotBases.dev);
    assert.equal(await sit.inputValue(),savedDoc.releaseTrmJenkins.sit);
    assert.deepEqual(errors, []);
    return { result: 'passed', browser: browser.version(), jiraLinks: true, localSettings: true, independentEnvironments: true, originalTemplate: true, savedTemplate: true, historyFile: true };
  } finally { await context.close(); }
};
