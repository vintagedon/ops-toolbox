/**
 * @file ascii-banner-smoke.mjs
 * @description Qualify the built ASCII Banner with local assets and external HTTP blocked
 * @license MIT
 * @usage node scripts/ascii-banner-smoke.mjs http://127.0.0.1:4177
 * Supply Playwright externally (no saved dependency), or set
 * ASCII_BANNER_PLAYWRIGHT_MODULE to its absolute ESM entry path.
 */
import assert from 'node:assert/strict';
import figlet from 'figlet/browser';

const base = new URL(process.argv[2]);
assert(['http:', 'https:'].includes(base.protocol), 'Supply an HTTP(S) build URL');
const fonts = ['Standard', 'Big', 'Slant', 'Banner', 'Block', 'Doom'];
// Independent expected output: register the package data directly, bypassing
// the application's menu, loader and generateBanner implementation.
for (const font of fonts) {
  const module = await import(`figlet/importable-fonts/${font}.js`);
  figlet.parseFont(font, module.default);
}
figlet.defaults({ fetchFontIfMissing: false });
const expected = (text, font, width = 80, horizontalLayout = 'default') =>
  figlet.textSync(text, { font, width, horizontalLayout });
const { chromium } = await import(process.env.ASCII_BANNER_PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true });
const requests = [], forbidden = [], errors = [], passed = [], outputs = [];
let activeCheck = 'browser setup';
async function check(name, run) {
  activeCheck = name;
  await run();
  passed.push(name);
}
try {
  const context = await browser.newContext({
    serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'],
  });
  // Routing disables the browser HTTP cache. blob:/data: downloads are local.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    requests.push(url.href);
    if ((['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) || /\.flf$/i.test(url.pathname)) {
      forbidden.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.setDefaultTimeout(10000);
  const input = page.getByPlaceholder('Hello World');
  const fontMenu = page.getByRole('combobox').nth(0);
  const layoutMenu = page.getByRole('combobox').nth(1);
  const widthInput = page.getByRole('spinbutton');
  async function outputIs(text, font, width = 80, layout = 'default') {
    const value = expected(text, font, width, layout);
    assert(value.trim().length > 2, 'Expected a real nonempty ASCII banner');
    await page.waitForFunction(value => document.querySelector('pre')?.textContent === value, value);
    assert.equal(await page.locator('pre').textContent(), value);
    await page.getByText(`${value.split('\n').length} lines · ${value.length} characters`, { exact: true }).waitFor();
    return value;
  }
  await check('initial Standard renders with only its font loaded', async () => {
    assert.equal((await page.goto(new URL('/ascii-banner', base).href)).status(), 200);
    await fontMenu.locator('option').nth(5).waitFor({ state: 'attached' });
    assert.deepEqual(await fontMenu.locator('option').evaluateAll(options => options.map(option => option.value)), fonts);
    await input.fill('Hi');
    const value = await outputIs('Hi', 'Standard');
    assert(!requests.some(url => /\/(Big|Slant|Banner|Block|Doom)-[^/]+\.js/.test(url)), 'Unselected font eagerly requested');
    outputs.push({ font: 'Standard', characters: value.length, control: 'initial' });
  });
  for (const font of fonts) {
    await check(`dropdown renders ${font}`, async () => {
      await fontMenu.selectOption(font);
      assert.equal(await fontMenu.inputValue(), font);
      const value = await outputIs('Hi', font);
      outputs.push({ font, characters: value.length, control: 'dropdown' });
    });
  }
  for (const font of [...fonts].reverse()) {
    await check(`preset renders ${font}`, async () => {
      await page.getByRole('button', { name: font, exact: true }).click();
      assert.equal(await fontMenu.inputValue(), font);
      await outputIs('Hi', font);
    });
  }
  await check('width, layouts and counters', async () => {
    await input.fill('Hello World Hello World');
    await widthInput.fill('40');
    for (const layout of ['full', 'fitted', 'default']) {
      await layoutMenu.selectOption(layout);
      await outputIs('Hello World Hello World', 'Standard', 40, layout);
    }
    await widthInput.fill('10');
    assert.equal(await widthInput.inputValue(), '40');
    await widthInput.fill('250');
    assert.equal(await widthInput.inputValue(), '200');
    await outputIs('Hello World Hello World', 'Standard', 200);
  });
  await check('50-character input limit', async () => {
    await input.fill('');
    await input.pressSequentially('A'.repeat(55));
    assert.equal(await input.inputValue(), 'A'.repeat(50));
    await outputIs('A'.repeat(50), 'Standard', 200);
  });
  await check('rapid text/font changes retain latest result', async () => {
    await input.fill('old text');
    await fontMenu.selectOption('Big');
    await input.fill('latest');
    await fontMenu.selectOption('Doom');
    await outputIs('latest', 'Doom', 200);
  });
  await check('clipboard and banner.txt preserve exact output', async () => {
    const value = await outputIs('latest', 'Doom', 200);
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.getByRole('button', { name: 'Copied!', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), value);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'banner.txt');
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'), value);
  });
  await check('clearing input preserves empty rendering and counts', async () => {
    await input.fill('');
    const value = expected('', 'Doom', 200);
    assert.equal(value.trim(), '');
    if (value) {
      // figlet retains the empty font's line height; preserve existing behavior.
      await page.waitForFunction(value => document.querySelector('pre')?.textContent === value, value);
      await page.getByText(`${value.split('\n').length} lines · ${value.length} characters`, { exact: true }).waitFor();
    } else {
      await page.getByText('Output will appear here…', { exact: true }).waitFor();
      await page.getByText('0 lines · 0 characters', { exact: true }).waitFor();
    }
  });
  await check('no errors or forbidden requests', async () => {
    assert.deepEqual(errors, [], 'Browser page/console errors');
    assert.deepEqual(forbidden, [], 'Off-origin HTTP(S) or .flf requests');
  });
  console.log(JSON.stringify({ status: 'pass', base: base.origin, browser: browser.version(), passed, outputs, errors, forbidden, requests }, null, 2));
  await context.close();
} catch (error) {
  console.error(JSON.stringify({ status: 'fail', check: activeCheck, error: String(error), passed, errors, forbidden, requests }, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
