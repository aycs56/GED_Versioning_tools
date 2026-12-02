// Run with an installed Playwright Browser handle. APIs are memory fixtures;
// no request is forwarded to Lark, Jenkins, or the user's local server.
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

module.exports = async function headerReferenceJourney(browser, root) {
  const href = 'https://igxy0zaeo1r.sg.larksuite.com/wiki/DTv4w1WeWiAVfxkZ7IXlXIV4gOh?from=from_copylink';
  const directory = path.join(root, 'version history');
  const output = path.join(root, 'docs/ai-team/qa');
  const evidence = { date: '2026-12-02', browser: browser.version(), scope: 'actual main HTML; memory APIs; no outbound forwarding', sources: {}, layouts: [], activations: [], requests: [], errors: [] };
  const texts = {};
  for (const [kind, file] of Object.entries({ product: 'app/index.html', design: 'docs/ai-team/design/release-tool-design.html' })) {
    texts[kind] = await fs.readFile(path.join(root, file));
    evidence.sources[file] = crypto.createHash('sha256').update(texts[kind]).digest('hex');
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  let openedDocument;
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    const json = value => route.fulfill({ contentType: 'application/json', body: JSON.stringify(value) });
    if (url.href === href) return route.fulfill({ contentType: 'text/html', body: '<title>QA reference destination</title>' });
    if (url.hostname !== 'ged-qa.test') return route.abort();
    if (url.pathname === '/' || url.pathname === '/design') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: texts[url.pathname === '/' ? 'product' : 'design'] });
    if (url.pathname === '/assets/ged-mark.svg') return route.fulfill({ contentType: 'image/svg+xml', body: await fs.readFile(path.join(root, 'app/assets/ged-mark.svg')) });
    if (url.pathname.startsWith('/api/')) evidence.requests.push({ path: url.pathname, method: request.method(), body: request.postDataJSON() });
    if (url.pathname === '/api/session') return json({ ok: true, csrf: 'memory-qa', historyDir: directory, credSet: false });
    if (url.pathname === '/api/templates') return json({ ok: true });
    if (url.pathname === '/api/history') return json({ ok: true, directory, files: ['QA-HEADER-812.gedrel', 'QA-ARCHIVE.gedrel'].map(name => ({ name, modifiedAt: '2026-12-02T00:00:00Z' })) });
    if (url.pathname === '/api/open') return json({ ok: true, path: path.join(directory, 'QA-HEADER-812.gedrel'), doc: openedDocument });
    return route.fulfill({ status: 404, body: 'Unexpected QA request' });
  });
  try {
    const product = await context.newPage(), design = await context.newPage();
    for (const [kind, page] of [['product', product], ['design', design]]) {
      page.on('pageerror', error => evidence.errors.push({ kind, message: error.message }));
      await page.goto('http://ged-qa.test/' + (kind === 'design' ? 'design' : ''));
      assert.equal(await page.locator('.brand-mark').evaluate(el => el.complete && el.naturalWidth > 0), true);
      if (kind === 'product') await page.waitForFunction(() => document.querySelector('#statusBar').textContent.includes('本機服務就緒'));
      await page.locator('#jiraSrc').fill('QA-HEADER-DRAFT');
      for (const width of [1280, 1440]) {
        await page.setViewportSize({ width, height: width === 1280 ? 800 : 900 });
        await page.locator('.topbar [data-act="import"]').focus();
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('#header-service-reference').evaluate(el => el === document.activeElement), true);
        const layout = await page.locator('#header-service-reference').evaluate(el => {
          const r = el.getBoundingClientRect(), s = getComputedStyle(el);
          const previous = el.previousElementSibling.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, gap: r.x - previous.right, outline: s.outlineWidth, text: el.textContent, href: el.href, target: el.target, rel: el.rel, scrollWidth: document.documentElement.scrollWidth };
        });
        assert.equal(layout.text.trim(), '上版服務與功能對照');
        assert.equal(layout.href, href); assert.equal(layout.target, '_blank');
        assert.match(layout.rel, /noopener/); assert.match(layout.rel, /noreferrer/);
        assert.ok(layout.right <= width && layout.gap >= 0 && layout.scrollWidth <= width);
        assert.equal(layout.outline, '3px');
        evidence.layouts.push({ kind, viewport: width, ...layout });
        await page.screenshot({ path: path.join(output, 'screenshots', `header-main-${kind}-${width}.png`) });
      }
    }
    for (const width of [1280, 1440]) {
      const pair = evidence.layouts.filter(item => item.viewport === width);
      for (const key of ['x', 'y', 'width', 'height', 'gap']) assert.equal(pair[0][key], pair[1][key]);
    }
    const stable = () => product.evaluate(() => ({ url: location.href, timeOrigin: performance.timeOrigin, jira: document.querySelector('#jiraSrc').value, file: document.querySelector('#fileName').value, state: document.querySelector('#fileState').textContent }));
    for (const action of ['mouse', 'Enter']) {
      const before = await stable(), count = context.pages().length;
      const popupPromise = context.waitForEvent('page');
      if (action === 'mouse') await product.locator('#header-service-reference').click();
      else { await product.locator('.topbar [data-act="import"]').focus(); await product.keyboard.press('Tab'); await product.keyboard.press('Enter'); }
      const popup = await popupPromise;
      await popup.waitForLoadState();
      assert.equal(popup.url(), href); assert.equal(await popup.evaluate(() => window.opener), null);
      assert.equal(context.pages().length, count + 1); assert.deepEqual(await stable(), before);
      await product.locator('#jiraSrc').fill(before.jira + '-' + action);
      assert.equal(await product.locator('#jiraSrc').inputValue(), before.jira + '-' + action);
      evidence.activations.push({ action, newTabs: 1, opener: null, originalPreserved: true, editable: true });
      await popup.close();
    }
    assert.equal(await product.locator('.topbar').getByText('另存新檔', { exact: true }).count(), 0);
    await product.locator('.topbar [data-act="save"]').click();
    await product.locator('[data-screen="S08-save"][data-state="ready"]').waitFor();
    assert.equal(await product.locator('#mTitle').textContent(), '儲存');
    await product.locator('#saveName').fill('812');
    const inputRect = await product.locator('#saveName').boundingBox(), listRect = await product.locator('#historySuggestions').boundingBox();
    assert.ok(Math.abs(inputRect.width - listRect.width) < 1);
    assert.equal(await product.locator('.history-name > span').textContent(), '.gedrel');
    await product.locator('#historySuggestions [role="option"]').click();
    assert.equal(await product.locator('#saveName').inputValue(), 'QA-HEADER-812');
    assert.equal(await product.locator('#nameConflict').isVisible(), true);
    await product.locator('#saveName').fill('QA-HEADER-812-X');
    assert.equal(await product.locator('#nameConflict').isVisible(), false);
    await product.locator('#saveName').fill('QA-HEADER-812');
    await product.locator('#historySave').click();
    await product.locator('[data-screen="S08-overwrite"]').waitFor();
    await product.locator('#mFoot').getByRole('button', { name: '取消', exact: true }).click();
    assert.equal(evidence.requests.filter(r => r.path === '/api/save').length, 0);
    evidence.save = { suggestionWidth: listRect.width, inputWidth: inputRect.width, suffixOutside: true, editableSuggestion: true, liveCollision: true, overwriteCancelledWithoutWrite: true };
    openedDocument = await product.evaluate(() => snapshot());
    openedDocument.jiraSrc = 'QA-memory-opened';
    await product.locator('.topbar [data-act="open"]').click();
    await product.locator('[data-screen="S08-open"][data-state="ready"]').waitFor();
    assert.equal(await product.locator('#mBody input').count(), 1);
    await product.locator('#historySelect').fill('NO-MATCH-812');
    assert.equal(await product.locator('#historyOptions [role="option"]').count(), 0);
    assert.equal(await product.locator('#historyOpen').isDisabled(), true);
    await product.locator('#historySelect').fill('812');
    assert.equal(await product.locator('#historyOptions [role="option"]').count(), 1);
    await product.locator('#historyOptions [role="option"]').click();
    assert.equal(evidence.requests.filter(r => r.path === '/api/open').length, 0);
    await product.locator('#historyOpen').click();
    await product.locator('[data-screen="S08-discard"]').waitFor();
    await product.locator('#historyOpen').click();
    await product.waitForFunction(() => document.querySelector('#jiraSrc').value === 'QA-memory-opened');
    const openRequests = evidence.requests.filter(r => r.path === '/api/open');
    assert.equal(openRequests.length, 1); assert.deepEqual(openRequests[0].body, { name: 'QA-HEADER-812.gedrel' });
    assert.match(await product.locator('#fileState').textContent(), /已儲存/);
    evidence.open = { singleKeywordCombo: true, noMatchDisablesOpen: true, selectionDoesNotOpen: true, discardConfirmation: true, selectedDocumentLoaded: true };
    assert.deepEqual(evidence.errors, []);
    // Keep only endpoint metadata; the report must not persist document payloads.
    evidence.requests = evidence.requests.map(({ path, method }) => ({ path, method }));
    evidence.result = 'passed';
    await fs.writeFile(path.join(output, 'header-main-results.json'), JSON.stringify(evidence, null, 2) + '\n');
    return evidence;
  } finally { await context.close(); }
};
