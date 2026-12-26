/**
 * @file releaseEditions.test.js
 * @description Opt-in browser qualification of served release artifacts, not Vite source.
 * @author vintagedon
 * @license MIT
 */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { qualifySubnetPlanner } from './subnetPlanner.test.js';

// Intentionally standalone: see README.md. Default Vitest excludes this exact file.
const required = name => {
  assert(process.env[name], `${name} is required; this qualification never skips missing prerequisites`);
  return process.env[name];
};
const modulePath = required('PLAYWRIGHT_MODULE');
assert(isAbsolute(modulePath), 'PLAYWRIGHT_MODULE must be an absolute installed Playwright module path');
const onlineOnly = process.argv.includes('--dns-online');
const plannerOnly = process.argv.includes('--subnet-planner');
assert(!onlineOnly || !plannerOnly, 'Choose one opt-in mode');
assert(process.argv.slice(2).every(arg => ['--dns-online', '--subnet-planner'].includes(arg)), 'Only --dns-online and --subnet-planner are supported');
const surfaces = await Promise.all(['full', 'airgap'].map(async edition => {
  const prefix = `OPS_${edition.toUpperCase()}`;
  const url = new URL(required(`${prefix}_URL`));
  assert(['http:', 'https:'].includes(url.protocol) && url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password,
    `${prefix}_URL must be a bare HTTP(S) origin`);
  const directory = resolve(required(`${prefix}_DIR`));
  const manifest = JSON.parse(await readFile(resolve(directory, 'edition-manifest.json'), 'utf8'));
  assert.equal(manifest.edition, edition);
  assert.equal(manifest.schemaVersion, 1);
  assert(manifest.source?.sha && Array.isArray(manifest.files) && manifest.files.length);
  assert(Array.isArray(manifest.tools) && manifest.tools.length);
  assert(Array.isArray(manifest.routePaths) && manifest.routePaths.includes('/'));
  assert(Array.isArray(manifest.excludedRoutes));
  assert.equal(new Set(manifest.routePaths).size, manifest.routePaths.length);
  for (const route of manifest.routePaths) assert(/^\/(?!\/)[^?#]*$/.test(route), `Invalid manifest route ${route}`);
  return { edition, url: url.origin, directory, manifest };
}));
const { chromium } = await import(pathToFileURL(modulePath).href);
const report = { startedAt: new Date().toISOString(), mode: onlineOnly ? 'real-provider-only' : plannerOnly ? 'subnet-planner-only' : 'deterministic', cases: [] };
const browser = await chromium.launch();
report.browser = browser.version();
let failures = 0;
const endpoint = 'https://cloudflare-dns.com/dns-query';
const expectedQuery = `${endpoint}?name=example.com&type=A`;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const pause = page => page.waitForTimeout(400); // Observe requests after settled output/debounce.
const dnsQuestion = [{ name: 'example.com', type: 1 }];
const dnsJsonResponse = body => ({ contentType: 'application/dns-json', body: JSON.stringify(body) });
const dnsSuccessResponse = dnsJsonResponse({
  Status: 0, Question: dnsQuestion, Answer: [{ name: 'example.com', type: 1, TTL: 60, data: '192.0.2.1' }],
});

// Bounded wait helper: cases never sleep arbitrarily and barriers never hang a run.
const DNS_SCRIPT_BOUND_MS = 30_000;
function withBound(promise, ms, message) {
  let timer;
  const bound = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, bound]).finally(() => clearTimeout(timer));
}

/**
 * One scripted synthetic response for the exact expected GET query. `hold`
 * parks the intercepted request at a barrier until release() so a case can
 * observe the pending UI before deciding the outcome.
 */
function scriptedDnsResponse(fulfill, { hold = false } = {}) {
  const entry = { state: 'armed', fulfill, gate: null, fulfillError: null };
  let arrivedResolve;
  entry.arrived = new Promise(resolve => { arrivedResolve = resolve; });
  let releaseResolve;
  if (hold) entry.gate = new Promise(resolve => { releaseResolve = resolve; });
  entry.markArrived = () => { entry.state = hold ? 'held' : 'taken'; arrivedResolve(); };
  entry.release = () => { if (releaseResolve) { entry.state = 'released'; releaseResolve(); releaseResolve = null; } };
  return entry;
}

function dnsScriptMode(...responses) {
  const queue = [...responses];
  return { value: 'script', responses: queue, script: [...responses], total: queue.length };
}

async function serveScriptedDns(intercepted, attempt, entry) {
  if (!entry) { // A request beyond the script is a duplicate or retry; abort it and let counts fail.
    attempt.script = 'aborted-unscripted';
    try { await intercepted.abort(); } catch {}
    return;
  }
  attempt.script = entry;
  entry.markArrived();
  if (entry.gate) {
    let timer;
    const bound = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Scripted DNS barrier exceeded ${DNS_SCRIPT_BOUND_MS}ms`)), DNS_SCRIPT_BOUND_MS); });
    try { await Promise.race([entry.gate, bound]); }
    catch (error) {
      clearTimeout(timer);
      entry.state = 'barrier-timeout'; entry.fulfillError = String(error?.message || error);
      try { await intercepted.abort(); } catch {}
      return;
    }
    clearTimeout(timer);
  }
  try {
    await intercepted.fulfill(entry.fulfill);
    entry.state = entry.state === 'released' ? 'fulfilled-after-release' : 'fulfilled';
  } catch (error) {
    // A fulfilled route is not proof of anything once the browser already failed the request.
    entry.state = 'fulfill-error'; entry.fulfillError = String(error?.message || error);
    try { await intercepted.abort(); } catch {}
  }
}

async function run(name, operation) {
  const result = { name, status: 'running' };
  report.cases.push(result);
  try { await operation(result); result.status = 'pass'; }
  catch (error) { result.status = 'fail'; result.error = error.stack; failures++; }
  console.log(`${result.status.toUpperCase()} ${name}${result.error ? `: ${result.error.split('\n')[0]}` : ''}`);
}

async function artifactIdentity(surface, result) {
  const response = await fetch(`${surface.url}/edition-manifest.json`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), surface.manifest, 'Served manifest differs from supplied artifact directory');
  // Bind the browser target to actual bytes, not merely a copied manifest.
  for (let offset = 0; offset < surface.manifest.files.length; offset += 12) {
    await Promise.all(surface.manifest.files.slice(offset, offset + 12).map(async file => {
      const path = resolve(surface.directory, file.path);
      assert(path.startsWith(surface.directory + sep), `Artifact path escapes directory: ${file.path}`);
      const hash = bytes => createHash('sha256').update(bytes).digest('hex');
      assert.equal(hash(await readFile(path)), file.sha256, `Local artifact changed: ${file.path}`);
      const served = await fetch(`${surface.url}/${file.path}`);
      assert.equal(served.status, 200, file.path);
      assert.equal(hash(Buffer.from(await served.arrayBuffer())), file.sha256, `Served artifact changed: ${file.path}`);
    }));
  }
  result.edition = surface.edition; result.source = surface.manifest.source;
  result.files = surface.manifest.files.length;
}

async function visit(surface, route, result, action = async () => {}, dnsMode = null, { viewport = { width: 1280, height: 900 }, theme } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport });
  if (theme) await context.addInitScript(value => localStorage.setItem('ops-theme-preference', value), theme);
  const requests = [], unexpected = [], errors = [], dnsRequests = [], dnsAttempts = [];
  result.requests = requests;
  await context.route('**/*', async intercepted => {
    const request = intercepted.request(); const url = new URL(request.url());
    if (url.origin === surface.url) return intercepted.continue();
    // Raw provider endpoint attempts, including wrong name/type/method, are all recorded.
    const attempt = { url: request.url(), method: request.method(), script: 'aborted' };
    if (dnsMode && url.origin + url.pathname === endpoint) dnsAttempts.push(attempt);
    // Only the exact expected GET query is ever served, and deterministic modes never continue it.
    if (dnsMode && attempt.url === expectedQuery && attempt.method === 'GET') {
      dnsRequests.push(attempt.url);
      if (Array.isArray(dnsMode.responses)) return serveScriptedDns(intercepted, attempt, dnsMode.responses.shift());
      if (dnsMode.value === 'real') { attempt.script = 'continued'; return intercepted.continue(); }
      if (dnsMode.value === 'fixture') { attempt.script = 'fixture-success'; return intercepted.fulfill(dnsSuccessResponse); }
      attempt.script = 'blocked';
    }
    return intercepted.abort();
  });
  context.on('request', request => {
    const event = { url: request.url(), method: request.method(), type: request.resourceType() };
    requests.push(event);
    // Observe raw attempts, including CSP-denied requests that never reach interception. Only the exact GET query is exempt.
    if (new URL(event.url).origin !== surface.url && !(dnsMode && event.url === expectedQuery && event.method === 'GET')) unexpected.push(event);
  });
  const page = await context.newPage(); page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(surface.url + route); assert.equal(response.status(), 200);
    await page.locator('main h1').first().waitFor();
    if (route === '/mermaid-renderer') await page.locator('main svg[id^="mermaid"]').first().waitFor();
    await page.evaluate(() => document.fonts.ready); await pause(page);
    await action(page, requests, dnsRequests, dnsAttempts);
    await pause(page);
    assert.deepEqual(unexpected, [], 'Unexpected external raw request attempts');
    assert.deepEqual(errors, [], 'Uncaught browser errors');
    assertExactProviderTotals(dnsMode, requests, dnsRequests, dnsAttempts);
  } finally {
    result.unexpected = unexpected; result.pageErrors = errors;
    if (dnsMode) { result.dnsRequests = dnsRequests; result.dnsAttempts = dnsAttempts; if (dnsMode.script) result.dnsScript = dnsMode.script; }
    await context.close();
  }
}

const localActions = {
  'subnet-calculator': async page => {
    await page.getByPlaceholder('10.0.0.0', { exact: true }).fill('192.0.2.0');
    await page.locator('main input[type=number]').fill('24'); await button(page, 'Go').click();
    const table = page.getByRole('table', { name: 'Leaf subnets' });
    await button(table, '192.0.2.0/24').waitFor();
    await button(page, 'Split').click();
    for (const value of ['192.0.2.0/25', '192.0.2.128/25']) await button(table, value).waitFor();
    await button(page, 'Join').click();
    await button(table, '192.0.2.0/24').waitFor();
  },
  'text-transformer': async page => {
    const input = 'a\n \t\n\u00A0\n\u200B\n\uFEFF\nb';
    await page.getByLabel('Input', { exact: true }).fill(input);
    await page.waitForFunction(() => document.querySelector('[aria-labelledby="text-preview-label"]')?.textContent === 'a\n\nb');
    await button(page, 'Apply').click(); assert.equal(await page.getByLabel('Input', { exact: true }).inputValue(), 'a\n\nb');
    await button(page, 'Undo Apply').click(); assert.equal(await page.getByLabel('Input', { exact: true }).inputValue(), input);
  },
  'ascii-banner': async page => {
    await page.getByPlaceholder('Hello World').fill('Ops'); await button(page, 'Doom').click();
    const expected = [' _____           ', '|  _  |          ', '| | | |_ __  ___ ', "| | | | '_ \\/ __|", '\\ \\_/ / |_) \\__ \\', ' \\___/| .__/|___/', '      | |        ', '      |_|        '].join('\n');
    await page.waitForFunction(expected => document.querySelector('main pre')?.textContent === expected, expected);
  },
  'markdown-previewer': async page => {
    await page.locator('main textarea').fill('# Qualification heading\n\n**Strong fixture** [Explicit link](https://example.invalid/explicit)');
    await page.getByTestId('preview-pane').getByRole('heading', { name: 'Qualification heading' }).waitFor();
    assert.equal(await page.getByTestId('preview-pane').locator('strong').textContent(), 'Strong fixture');
    assert.equal(await page.getByRole('link', { name: 'Explicit link' }).getAttribute('href'), 'https://example.invalid/explicit');
  },
  'mermaid-renderer': async page => {
    await page.locator('main .cm-content[contenteditable=true]').fill('flowchart LR\n A[QualificationStart] --> B[QualificationDone]\n style A fill:#fff,stroke:#333');
    await page.locator('main svg').filter({ hasText: 'QualificationDone' }).waitFor();
    assert.match(await page.locator('main svg').filter({ hasText: 'QualificationDone' }).textContent(), /QualificationStart/);
  },
};

const markdownProbes = [
  ['Markdown image', '![probe](https://example.invalid/pixel.png)'],
  ['HTML srcset', '<picture><source srcset="https://example.invalid/a.png 1x"><img src="https://example.invalid/b.png"></picture>'],
  ['SVG image', '<svg><image href="https://example.invalid/pixel.svg" /></svg>'],
  ['SVG image fragment', '<svg><image href="#pixel" /></svg>'],
  ['SVG xlink fragment', '<svg><image xlink:href="#pixel" /></svg>'],
  ['relative image', '<img src="/private-input-image.png">'],
  ['inline style', '<div style="background-image:url(https://example.invalid/style.png)">Styled text</div>'],
  ['style import', '<style>@import url(https://example.invalid/style.css);</style>'],
];
const mermaidProbes = [
  ["percent label before image", "flowchart TD\n A[100%%CPU] --> B@{img: \"https://example.invalid/percent.png\",label:\"HostileProbe\",w:60,h:60}"],
  ["frontmatter scalar fence before image", "---\ntitle: |\n  ---\n  \"\n---\nflowchart TD\n A@{img: \"https://example.invalid/scalar.png\",label:\"HostileProbe\",w:60,h:60}"],
  ["encoded Mermaid CSS marker", "flowchart TD\n A[\"<span style='background-image:uﬂ°°114¶ßl(https://example.invalid/marker.png);display:block;width:60px;height:60px'>HostileProbe</span>\"]"],
  ['image metadata', 'flowchart TD\n A@{ img: "https://example.invalid/pixel.png", label: "HostileProbe", w: 60, h: 60 }'],
  ['relative image metadata', 'flowchart TD\n A@{ img: "/private-input-image.png", label: "HostileProbe", w: 60, h: 60 }'],
  ['HTML image', 'flowchart TD\n A["<img src=\'https://example.invalid/pixel.png\'>HostileProbe"]'],
  ['HTML background URL', 'flowchart TD\n A["<span style=\'display:block;width:100px;height:100px;background-image:url(https://example.invalid/style.png)\'>HostileProbe</span>"]'],
  ['HTML background fragment', 'flowchart TD\n A["<span style=\'display:block;width:100px;height:100px;background-image:url(#foo)\'>HostileProbe</span>"]'],
  ['style import', '%%{init: {"themeCSS": "@import url(https://example.invalid/style.css);"}}%%\nflowchart TD\n A[HostileProbe]'],
];

// Mermaid 12.3.0 uses marked's lexer but its own HTML renderer: image
// tokens fall back to literal node.raw. Keep the review's three examples in
// the real-browser suite so a future parser upgrade cannot silently load them.
const literalMermaidImages = [
  ['nested image alt', '![a[b]](https://example.invalid/pixel.png)'],
  ['escaped image alt', '![a\\]](https://example.invalid/pixel.png)'],
  ['reference image', '![a][r]\n\n  [r]: https://example.invalid/pixel.png'],
];

async function rendererProbe(surface, tool, name, source, result) {
  await visit(surface, '/' + tool, result, async (page, requests) => {
    const start = requests.length;
    if (tool === 'markdown-previewer') {
      await page.locator('main textarea').fill('# HostileProbe\n\n' + source);
      await page.getByTestId('preview-pane').getByRole('heading', { name: 'HostileProbe' }).waitFor();
    } else {
      await page.locator('main .cm-content[contenteditable=true]').fill(source);
      let completed = false;
      for (let attempt = 0; attempt < 120; attempt++) {
        const premature = requests.slice(start).filter(event => ['image', 'media', 'stylesheet', 'font'].includes(event.type));
        assert.deepEqual(premature, [], `${name}: automatic resource attempts before rendering completed`);
        completed = await page.evaluate(() => [...document.querySelectorAll('main svg')].some(svg => svg.textContent.includes('HostileProbe'))
          || [...document.querySelectorAll('main details, main [role="alert"]')].some(element => /resource|unsupported|external|privacy/i.test(element.textContent)));
        if (completed) break;
        await page.waitForTimeout(100);
      }
      assert(completed, 'Hostile input neither rendered nor reported a resource restriction');
    }
    await page.waitForTimeout(800);
    const resources = requests.slice(start).filter(event => ['image', 'media', 'stylesheet', 'font'].includes(event.type));
    assert.deepEqual(resources, [], `${name}: automatic resource attempts (including same-origin)`);
    // Recovery must still render normal content after a rejected/neutralized input.
    await localActions[tool](page);
  });
}

// DNS result observers, bounded by the page's default timeout. Error banners also expose a
// role=status span, so the DNS status line is the paragraph inside the result panel.
const mainStatus = page => page.locator('main p[role="status"]');
const completedResult = page => page.locator('section[aria-label="Completed DNS result"]');
const expectedDnsCsv = status => `Query,Query type,Provider,Status,Name,Record type,TTL,Data\r\n"example.com","A","Cloudflare","${status}","","","",""`;

async function dnsStatusBecomes(page, text) {
  await mainStatus(page).filter({ hasText: text }).waitFor();
  assert.equal(await mainStatus(page).textContent(), text);
}

async function assertDnsCompletedQuery(page, status) {
  const section = completedResult(page);
  await section.waitFor();
  assert.equal(await section.locator('label').filter({ hasText: 'Completed query' }).count(), 1);
  assert.equal(await section.locator('pre').textContent(), `Domain: example.com\nRecord type: A\nProvider: Cloudflare\nStatus: ${status}`);
}

async function assertDnsAbsent(page) {
  assert.equal(await completedResult(page).count(), 0, 'A completed DNS result is still visible');
  assert.equal(await page.getByRole('table', { name: 'DNS answers' }).count(), 0, 'The DNS answer table is still visible');
  assert.equal(await button(page, 'Copy results').count(), 0, 'The copy control is still visible');
  assert.equal(await button(page, 'Download CSV').count(), 0, 'The download control is still visible');
  assert(!/192\.0\.2\.1/.test(await page.locator('main').innerText()), 'A stale answer is still visible');
}

async function seedDnsAnswer(page) {
  await button(page, 'Look up').click();
  await page.getByRole('table', { name: 'DNS answers' }).waitFor();
  assert.match(await page.locator('tbody').innerText(), /192\.0\.2\.1/);
  await dnsStatusBecomes(page, 'Lookup complete. 1 answer.');
}

async function dnsDownload(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download CSV').click()]);
  assert.equal(download.suggestedFilename(), 'dns-lookup.csv');
  assert.equal(await download.failure(), null);
  return readFile(await download.path(), 'utf8');
}

const assertExactGetAttempts = attempts => assert(attempts.every(attempt => attempt.url === expectedQuery && attempt.method === 'GET'),
  'Only the exact GET provider query may be attempted');

// Counts taken inside an action cannot see a late retry, so every deterministic case is
// totaled again after the final pause: raw events and intercepted attempts must both equal
// the script, and nothing beyond the script is accepted.
function assertExactProviderTotals(dnsMode, requests, dnsRequests, dnsAttempts) {
  if (!dnsMode || dnsMode.value === 'real') return; // The opt-in real provider run is not deterministic.
  const { total } = dnsMode;
  assert(Number.isInteger(total) && total >= 0, 'Deterministic DNS cases must declare their exact expected provider GET total');
  const raw = requests.filter(event => { const url = new URL(event.url); return url.origin + url.pathname === endpoint; });
  assert.deepEqual(
    { raw: raw.length, intercepted: dnsAttempts.length, exact: dnsRequests.length, unscripted: dnsAttempts.filter(attempt => attempt.script === 'aborted-unscripted').length },
    { raw: total, intercepted: total, exact: total, unscripted: 0 },
    `Provider attempts after the final observation period must equal the ${total} scripted GETs; a late, extra or unscripted attempt fails`);
  assert(raw.every(event => event.url === expectedQuery && event.method === 'GET'), 'Raw provider attempts include a wrong name, type or method');
}

try {
  for (const surface of surfaces) await run(`${surface.edition}: artifact byte identity`, result => artifactIdentity(surface, result));
  if (failures) throw new Error('Artifact identity failed; browser results would not qualify the supplied artifacts');
  if (onlineOnly) {
    const surface = surfaces.find(item => item.edition === 'full');
    await run('full: explicit real Cloudflare DNS success', result => visit(surface, '/dns-lookup', result, async (page, requests, queries) => {
      await page.getByLabel('Domain', { exact: true }).fill('example.com'); assert.equal(queries.length, 0);
      await button(page, 'Look up').click(); await page.getByRole('table', { name: 'DNS answers' }).waitFor();
      assert.deepEqual(queries, [expectedQuery]); assert(await page.locator('tbody tr').count() > 0);
    }, { value: 'real' }));
  } else if (!plannerOnly) {
    for (const surface of surfaces) {
      for (const route of surface.manifest.routePaths) await run(`${surface.edition}: route ${route}`, result => visit(surface, route, result, async page => {
        assert((await page.locator('main h1').first().innerText()).trim(), 'Route must render a nonempty primary heading');
        assert(!/not found|unavailable in this edition/i.test(await page.locator('main h1').first().innerText()));
      }));
      for (const excluded of surface.manifest.excludedRoutes) await run(`${surface.edition}: excluded /${excluded.path}`, result => visit(surface, '/' + excluded.path, result, async page => {
        assert.equal(await page.locator('main h1').first().innerText(), 'Unavailable in this edition');
      }));
      await run(`${surface.edition}: unknown route`, result => visit(surface, '/qualification-unknown-route', result, async page => {
        assert.match(await page.locator('main').innerText(), /not found/i);
      }));
      for (const [tool, action] of Object.entries(localActions)) await run(`${surface.edition}: action ${tool}`, result => visit(surface, '/' + tool, result, action));
      await run(`${surface.edition}: Mermaid unregistered icon remains local`, result => visit(surface, '/mermaid-renderer', result, async (page, requests) => {
        const start = requests.length;
        await page.locator('main .cm-content[contenteditable=true]').fill('flowchart TD\n A@{icon: "logos:mermaid", label: "IconProbe"}');
        const diagram = page.locator('main svg').filter({hasText:'IconProbe'}).first();
        await diagram.waitFor();
        // Mermaid resolves only registered packs; no network loader is installed.
        // Unknown packs render the bundled question-mark icon, without a fetch.
        assert.match(await diagram.textContent(), /\?/);
        assert.equal(await diagram.locator('img, image').count(), 0);
        assert(await page.getByTitle('Download SVG').isEnabled());
        await page.waitForTimeout(800);
        assert.deepEqual(requests.slice(start).filter(event => ['fetch', 'xhr', 'image', 'media', 'stylesheet', 'font'].includes(event.type)), []);
        await localActions['mermaid-renderer'](page);
      }));
      for (const [name, label] of literalMermaidImages) {
        await run(`${surface.edition}: Mermaid literal ${name}`, result => visit(surface, '/mermaid-renderer', result, async (page, requests) => {
          const start = requests.length;
          await page.locator('main .cm-content[contenteditable=true]').fill('flowchart TD\n A["`' + label + '`"]');
          const diagram = page.locator('main svg').filter({ hasText: 'example.invalid/pixel.png' }).first();
          await diagram.waitFor();
          assert.match(await diagram.textContent(), /!\[/);
          assert.equal(await diagram.locator('img, image').count(), 0);
          assert(await page.getByTitle('Download SVG').isEnabled());
          await page.waitForTimeout(800);
          assert.deepEqual(requests.slice(start).filter(event => ['image', 'media', 'stylesheet', 'font'].includes(event.type)), []);
          await localActions['mermaid-renderer'](page);
        }));
      }
      for (const [tool, probes] of [['markdown-previewer', markdownProbes], ['mermaid-renderer', mermaidProbes]]) {
        for (const [name, source] of probes) await run(`${surface.edition}: ${tool} ${name}`, result => rendererProbe(surface, tool, name, source, result));
      }
    }
    const surface = surfaces.find(item => item.edition === 'full');
    const mode = { value: 'fixture', total: 2 }; // One GET per valid submit: the fixture success, then the blocked submit.
    await run('full: DNS explicit action, invalid input, blocked network and local continuation', result => visit(surface, '/dns-lookup', result, async (page, requests, queries, attempts) => {
      const domain = page.getByLabel('Domain', { exact: true });
      assert.deepEqual(queries, []); // Zero on opening.
      assert.equal(requests.filter(event => event.url === expectedQuery).length, 0);
      await domain.fill('https://invalid.example/path'); await button(page, 'Look up').click();
      await page.getByRole('alert').filter({ hasText: 'Enter a valid ASCII hostname' }).waitFor();
      assert.deepEqual(queries, []); // Zero after invalid input.
      await domain.fill('example.com'); await pause(page); // Zero while typing, after the UI settles.
      assert.deepEqual(queries, []);
      assert.equal(requests.filter(event => event.url === expectedQuery).length, 0);
      await button(page, 'Look up').click(); await page.getByRole('table', { name: 'DNS answers' }).waitFor();
      assert.match(await page.locator('tbody').innerText(), /192\.0\.2\.1/); assert.deepEqual(queries, [expectedQuery]);
      const query = requests.filter(event => event.url === expectedQuery); assert.equal(query.length, 1); assert.equal(query[0].method, 'GET');
      mode.value = 'blocked'; await button(page, 'Look up').click();
      await page.getByRole('alert').filter({ hasText: 'Network request failed' }).waitFor();
      assert.deepEqual(queries, [expectedQuery, expectedQuery]); // Exactly one GET per valid submit, no retries or duplicates.
      assert.equal(requests.filter(event => event.url === expectedQuery).length, 2);
      for (const request of requests.filter(event => event.url === expectedQuery)) assert.equal(request.method, 'GET');
      assert(attempts.every(attempt => attempt.url === expectedQuery && attempt.method === 'GET'), 'Only the exact GET provider query may be attempted');
      for (const tool of ['subnet-calculator', 'text-transformer', 'ascii-banner']) {
        await page.goto(surface.url + '/' + tool); await localActions[tool](page);
      }
      assert.equal(queries.length, 2);
    }, mode));

    // 2.2 transitions: each case submits again in the same page after establishing a visible answer.
    const completedFixtures = [
      ['empty', 'No answers returned for this record type.', { Status: 0, Question: dnsQuestion, Answer: [] }],
      ['nxdomain', 'Domain not found (NXDOMAIN).', { Status: 3, Question: dnsQuestion }],
      ['dns-error', 'DNS response code 2. No successful lookup result.', { Status: 2, Question: dnsQuestion }],
    ];
    await run('full: DNS transitions clear the visible answer while pending, then complete empty, NXDOMAIN and DNS error distinctly', result => {
      const held = completedFixtures.map(([, , body]) => scriptedDnsResponse(dnsJsonResponse(body), { hold: true }));
      const mode = dnsScriptMode(
        scriptedDnsResponse(dnsSuccessResponse), held[0],
        scriptedDnsResponse(dnsSuccessResponse), held[1],
        scriptedDnsResponse(dnsSuccessResponse), held[2],
      );
      return visit(surface, '/dns-lookup', result, async (page, requests, queries, attempts) => {
        await page.getByLabel('Domain', { exact: true }).fill('example.com');
        result.csv = {};
        try {
          for (let index = 0; index < completedFixtures.length; index++) {
            const [status, text] = completedFixtures[index];
            await seedDnsAnswer(page);
            await button(page, 'Look up').click();
            await withBound(held[index].arrived, 10_000, `${status} fixture request never reached the barrier`);
            await dnsStatusBecomes(page, 'Looking up… You can cancel or start another lookup.');
            await assertDnsAbsent(page);
            held[index].release();
            await dnsStatusBecomes(page, text);
            await assertDnsCompletedQuery(page, status);
            assert.equal(await page.getByRole('table', { name: 'DNS answers' }).count(), 0, 'A completed non-answer fixture must not render answer rows');
            assert(await button(page, 'Copy results').isEnabled());
            assert(await button(page, 'Download CSV').isEnabled());
            const csv = await dnsDownload(page);
            assert.equal(csv, expectedDnsCsv(status), `${status} CSV must match this completed query with no stale data`);
            result.csv[status] = csv;
          }
          assert.deepEqual(queries, Array.from({ length: 6 }, () => expectedQuery));
          assertExactGetAttempts(attempts);
        } finally {
          for (const entry of held) entry.release();
        }
      }, mode);
    });

    await run('full: DNS HTTP 503 and malformed responses keep failure outcomes without completed results or exports', result => {
      const held503 = scriptedDnsResponse({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' }, { hold: true });
      const heldMalformed = scriptedDnsResponse(dnsJsonResponse({
        Status: 0, Question: [{ name: 'mismatched.example', type: 1 }],
        Answer: [{ name: 'mismatched.example', type: 1, TTL: 60, data: '192.0.2.1' }],
      }), { hold: true });
      const mode = dnsScriptMode(scriptedDnsResponse(dnsSuccessResponse), held503, scriptedDnsResponse(dnsSuccessResponse), heldMalformed);
      return visit(surface, '/dns-lookup', result, async (page, requests, queries, attempts) => {
        await page.getByLabel('Domain', { exact: true }).fill('example.com');
        try {
          await seedDnsAnswer(page);
          await button(page, 'Look up').click();
          await withBound(held503.arrived, 10_000, 'HTTP 503 fixture request never reached the barrier');
          await dnsStatusBecomes(page, 'Looking up… You can cancel or start another lookup.');
          await assertDnsAbsent(page);
          held503.release();
          await page.getByRole('alert').filter({ hasText: 'Cloudflare returned HTTP 503. Try again later.' }).waitFor();
          await dnsStatusBecomes(page, 'Lookup failed.');
          await assertDnsAbsent(page);
          await pause(page);
          await dnsStatusBecomes(page, 'Lookup failed.');
          await assertDnsAbsent(page);

          await seedDnsAnswer(page);
          await button(page, 'Look up').click();
          await withBound(heldMalformed.arrived, 10_000, 'Malformed fixture request never reached the barrier');
          await dnsStatusBecomes(page, 'Looking up… You can cancel or start another lookup.');
          await assertDnsAbsent(page);
          heldMalformed.release();
          await page.getByRole('alert').filter({ hasText: 'Cloudflare returned an invalid DNS response. No result is available.' }).waitFor();
          await dnsStatusBecomes(page, 'Lookup failed.');
          await assertDnsAbsent(page);
          await pause(page);
          await dnsStatusBecomes(page, 'Lookup failed.');
          await assertDnsAbsent(page);
          assert.deepEqual(queries, Array.from({ length: 4 }, () => expectedQuery));
          assertExactGetAttempts(attempts);
        } finally {
          held503.release(); heldMalformed.release();
        }
      }, mode);
    });

    await run('full: DNS cancellation aborts the held request, keeps the cancelled state and recovers', result => {
      const heldSuccess = scriptedDnsResponse(dnsSuccessResponse, { hold: true });
      const mode = dnsScriptMode(scriptedDnsResponse(dnsSuccessResponse), heldSuccess, scriptedDnsResponse(dnsSuccessResponse));
      return visit(surface, '/dns-lookup', result, async (page, requests, queries, attempts) => {
        await page.getByLabel('Domain', { exact: true }).fill('example.com');
        try {
          await seedDnsAnswer(page);
          await button(page, 'Look up').click();
          await withBound(heldSuccess.arrived, 10_000, 'Held success request never reached the barrier');
          await dnsStatusBecomes(page, 'Looking up… You can cancel or start another lookup.');
          await assertDnsAbsent(page);
          // Arm the failure listener for the exact held request before clicking Cancel.
          const requestfailed = page.waitForEvent('requestfailed', { predicate: request => request.url() === expectedQuery, timeout: 10_000 });
          await button(page, 'Cancel lookup').click();
          const failed = await requestfailed;
          assert.equal((await failed.failure())?.errorText, 'net::ERR_ABORTED', 'Cancellation must abort the held request; a resolved route.fulfill() is insufficient');
          heldSuccess.release();
          await dnsStatusBecomes(page, 'Lookup cancelled.');
          await assertDnsAbsent(page);
          await pause(page); // No late overwrite by the released response.
          await dnsStatusBecomes(page, 'Lookup cancelled.');
          await assertDnsAbsent(page);
          // A fresh valid lookup recovers the workspace.
          await button(page, 'Look up').click();
          await page.getByRole('table', { name: 'DNS answers' }).waitFor();
          assert.match(await page.locator('tbody').innerText(), /192\.0\.2\.1/);
          await dnsStatusBecomes(page, 'Lookup complete. 1 answer.');
          assert.equal(await completedResult(page).count(), 1);
          assert(await button(page, 'Copy results').isEnabled());
          assert(await button(page, 'Download CSV').isEnabled());
          assert.deepEqual(queries, Array.from({ length: 3 }, () => expectedQuery));
          assertExactGetAttempts(attempts);
        } finally {
          heldSuccess.release();
        }
      }, mode);
    });
  }
  if (!onlineOnly) {
    for (const surface of surfaces) await qualifySubnetPlanner({ surface, run, visit });
  }
} catch (error) {
  failures++; report.fatal = error.stack;
} finally {
  report.finishedAt = new Date().toISOString(); report.failures = failures; report.status = failures ? 'fail' : 'pass';
  await browser.close();
  const output = resolve(process.env.OPS_BROWSER_REPORT || 'release-editions-browser-report.json');
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.status.toUpperCase()}: ${report.cases.length} cases; ${failures} failures; ${output}`);
  process.exitCode = failures ? 1 : 0;
}
