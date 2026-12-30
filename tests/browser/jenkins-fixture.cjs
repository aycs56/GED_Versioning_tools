// QA journeys intercept every Jenkins route. Use the same per-browser store as the UI.
module.exports = async function installUatFixture(page) {
  await page.evaluate(async () => {
    await saveBrowserAccount(accountKey('uat'), 'qa-fixture', 'fixture-only');
    await refreshJenkinsAccount('uat');
  });
};
