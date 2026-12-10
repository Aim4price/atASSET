const assert = require('node:assert/strict');

module.exports = async function setVat(page, label, included, scope = '') {
  const selector = `${scope} button[role="switch"][aria-label="${label}"]`.trim();
  await page.waitForSelector(selector, {visible:true});
  if (await page.$eval(selector, button => button.getAttribute('aria-checked')) !== String(included)) {
    await page.click(selector);
  }
  const state = await page.$eval(selector, button => [button.getAttribute('aria-checked'), button.textContent.trim()]);
  assert.deepEqual(state, [String(included), included ? 'Incl. VAT' : 'Excl. VAT']);
};
