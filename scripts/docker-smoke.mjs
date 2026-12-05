/**
 * @file docker-smoke.mjs
 * @description Verify prerendered routes, SPA fallback and a lazy tool against a running static image.
 * @author vintagedon
 * @license MIT
 */
import assert from 'node:assert/strict';

const HOME_TITLE = 'Ops Toolbox — Client-Side Developer Utilities';
const TOOL_PATH = 'text-transformer';
const TOOL_TITLE = 'Text Transformer — Ops Toolbox';
const MERMAID_HEADING = 'Mermaid Renderer';
const UNKNOWN_PATH = '__docker_smoke_unknown_route__';
const TIMEOUT_MS = 30_000;

async function check(label, operation) {
  try {
    await operation();
    console.log(`PASS ${label}`);
  } catch (error) {
    throw new Error(`${label}: ${error.message}`, { cause: error });
  }
}

async function main() {
  assert(process.argv[2], 'Usage: node scripts/docker-smoke.mjs <base-url>');
  const base = new URL(process.argv[2]);
  assert(['http:', 'https:'].includes(base.protocol), 'Base URL must use HTTP(S)');
  assert(!base.username && !base.password, 'Base URL must not contain credentials');
  base.search = '';
  base.hash = '';
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  const url = path => new URL(path, base).href;
  const title = html => html.match(/<title>([^<]*)<\/title>/i)?.[1];
  async function html(path) {
    const response = await fetch(url(path), { signal: AbortSignal.timeout(TIMEOUT_MS) });
    assert.equal(response.status, 200, `expected HTTP 200, received ${response.status}`);
    assert.equal(new URL(response.url).origin, base.origin, 'response left the base origin');
    assert.match(response.headers.get('content-type') || '', /text\/html/i);
    return response.text();
  }
  await check('home HTML title', async () => assert.equal(title(await html('')), HOME_TITLE));
  await check('direct tool HTML title', async () => assert.equal(title(await html(TOOL_PATH)), TOOL_TITLE));
  await check('unknown route SPA shell', async () => {
    const body = await html(UNKNOWN_PATH);
    assert.equal(title(body), HOME_TITLE);
    assert.match(body, /id=["']root["']/);
    assert.match(body, /<script\b[^>]*type=["']module["']/);
  });

  // A local installed driver may be supplied without changing the application's lockfile.
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
  console.log(`Browser: ${chromium.name()}`);
  const browser = await chromium.launch({ headless: true });
  console.log(`Browser version: ${browser.version()}`);
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const violations = [];
    await context.route('**/*', async route => {
      const request = new URL(route.request().url());
      if (['http:', 'https:'].includes(request.protocol) && request.origin !== base.origin) {
        violations.push(`off-origin request: ${request.origin}${request.pathname}`);
        await route.abort();
      } else {
        await route.continue();
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(TIMEOUT_MS);
    page.setDefaultNavigationTimeout(TIMEOUT_MS);
    page.on('pageerror', error => violations.push(`page error: ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error') violations.push(`console error: ${message.text()}`);
    });
    await check('browser not-found view', async () => {
      await page.goto(url(UNKNOWN_PATH), { waitUntil: 'networkidle' });
      await page.getByRole('heading', { name: 'Tool Not Found', exact: true }).waitFor();
      assert.deepEqual(violations, []);
    });
    await check('browser lazy Mermaid tool', async () => {
      let lazyChunkLoaded = false;
      page.on('response', response => {
        if (response.ok() && /\/assets\/MermaidRenderer-[^/]+\.js$/.test(new URL(response.url()).pathname)) {
          lazyChunkLoaded = true;
        }
      });
      await page.goto(url('mermaid-renderer'), { waitUntil: 'networkidle' });
      await page.getByRole('heading', { name: MERMAID_HEADING, exact: true }).waitFor();
      assert(lazyChunkLoaded, 'Mermaid lazy chunk did not load');
      assert.deepEqual(violations, []);
    });
    await context.close();
  } finally {
    await browser.close();
  }
  console.log('Docker smoke checks passed.');
}

main().catch(error => {
  console.error(`FAIL ${error.message}`);
  process.exitCode = 1;
});
