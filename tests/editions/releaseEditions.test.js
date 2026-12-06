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
  const requests = [], unexpected = [], errors = [], dnsRequests = [];
  result.requests = requests;
  await context.route('**/*', async intercepted => {
    const request = intercepted.request(); const url = new URL(request.url());
    if (url.origin === surface.url) return intercepted.continue();
    if (dnsMode && url.origin + url.pathname === endpoint) {
      dnsRequests.push(request.url());
      if (dnsMode.value === 'real') return intercepted.continue();
      if (dnsMode.value === 'fixture') return intercepted.fulfill({ contentType: 'application/dns-json', body: JSON.stringify({
        Status: 0, Question: [{ name: 'example.com', type: 1 }],
        Answer: [{ name: 'example.com', type: 1, TTL: 60, data: '192.0.2.1' }],
      }) });
    }
    return intercepted.abort();
  });
  context.on('request', request => {
    const event = { url: request.url(), method: request.method(), type: request.resourceType() };
    requests.push(event);
    // Observe raw attempts, including CSP-denied requests that never reach interception.
    if (new URL(event.url).origin !== surface.url && !(dnsMode && event.url === expectedQuery)) unexpected.push(event);
  });
  const page = await context.newPage(); page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(surface.url + route); assert.equal(response.status(), 200);
    await page.locator('main h1').first().waitFor();
    if (route === '/mermaid-renderer') await page.locator('main svg[id^="mermaid"]').first().waitFor();
    await page.evaluate(() => document.fonts.ready); await pause(page);
    await action(page, requests, dnsRequests);
    await pause(page);
    assert.deepEqual(unexpected, [], 'Unexpected external raw request attempts');
    assert.deepEqual(errors, [], 'Uncaught browser errors');
  } finally {
    result.unexpected = unexpected; result.pageErrors = errors;
    if (dnsMode) result.dnsRequests = dnsRequests;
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
    const mode = { value: 'fixture' };
    await run('full: DNS explicit action, invalid input, blocked network and local continuation', result => visit(surface, '/dns-lookup', result, async (page, requests, queries) => {
      const domain = page.getByLabel('Domain', { exact: true });
      await domain.fill('https://invalid.example/path'); await button(page, 'Look up').click();
      await page.getByRole('alert').waitFor(); assert.deepEqual(queries, []);
      await domain.fill('example.com'); await pause(page); assert.deepEqual(queries, []);
      await button(page, 'Look up').click(); await page.getByRole('table', { name: 'DNS answers' }).waitFor();
      assert.match(await page.locator('tbody').innerText(), /192\.0\.2\.1/); assert.deepEqual(queries, [expectedQuery]);
      const query = requests.filter(event => event.url === expectedQuery); assert.equal(query.length, 1); assert.equal(query[0].method, 'GET');
      mode.value = 'blocked'; await button(page, 'Look up').click();
      await page.getByRole('alert').filter({ hasText: 'Network request failed' }).waitFor();
      assert.deepEqual(queries, [expectedQuery, expectedQuery]);
      for (const tool of ['subnet-calculator', 'text-transformer', 'ascii-banner']) {
        await page.goto(surface.url + '/' + tool); await localActions[tool](page);
      }
      assert.equal(queries.length, 2);
    }, mode));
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
