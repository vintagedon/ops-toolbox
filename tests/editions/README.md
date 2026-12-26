---
title: Release edition browser qualification
description: Opt-in checks of built full and airgap artifacts in Chromium.
status: Active
tags:
  - type: directory-readme
  - domain: architecture
---

# Release edition browser qualification

`releaseEditions.test.js` is a standalone Node runner. It is excluded explicitly from default Vitest discovery. It uses an already installed Playwright module and Chromium; it does not install a browser or add an npm dependency. Missing inputs, unavailable browsers, changed artifact bytes, browser errors and failed checks exit nonzero. Nothing is silently skipped.

## Run against built artifacts

Build both editions, extract their release archives into separate directories, and serve each with the release nginx configuration (including SPA fallback). Supply the two bare HTTP(S) origins and their matching artifact directories. Do not use a Vite development server. A Docker image can also be checked by supplying its published origin and matching extracted artifact directory.

```bash
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
PLAYWRIGHT_BROWSERS_PATH=/absolute/path/to/installed/browser-cache \
OPS_FULL_URL=http://127.0.0.1:4800 \
OPS_AIRGAP_URL=http://127.0.0.1:4801 \
OPS_FULL_DIR=/absolute/path/to/extracted/full \
OPS_AIRGAP_DIR=/absolute/path/to/extracted/airgap \
OPS_BROWSER_REPORT=/absolute/path/to/browser-report.json \
node tests/editions/releaseEditions.test.js
```

`PLAYWRIGHT_MODULE`, both URLs and both directories are required. `PLAYWRIGHT_BROWSERS_PATH` is needed if the browser is outside Playwright's normal cache. `OPS_BROWSER_REPORT` defaults to `release-editions-browser-report.json` in the current directory; prefer an evidence directory outside the checkout. The report includes browser version, source revision, every case, raw requests, intercepted DNS requests and failures. The runner compares the served manifest with the supplied manifest, then verifies every listed file's hash both on disk and over HTTP before testing the browser.

## What this proves

- Every declared route loads directly in a fresh browser context, including lazy tool modules. Each manifest's excluded routes show the edition-unavailable state; an unknown route shows not found. No fixed tool count is assumed.
- All unexpected external requests are recorded at the raw browser request event and aborted by interception. A CSP block is not treated as proof of zero attempts. Service workers are disabled.
- Representative local actions work: known subnet split/join, Unicode blank-line transform plus Apply/Undo, byte-exact bundled Doom banner, normal Markdown with an explicit navigation link, and a Mermaid flowchart with ordinary styling.
- Hostile Markdown and Mermaid image/style fixtures cause zero automatic image/media/stylesheet/font requests after input, including same-origin requests. Markdown SVG image fragment/xlink fragment and Mermaid HTML background-fragment fixtures guard against accidentally loading the current document. Normal rendering must still work afterward. Remote links are preserved but never clicked.
- Full-edition DNS performs no implicit or invalid-input query: zero provider requests on opening, while typing and after invalid input; exactly one GET per valid submit, with retries, duplicates, wrong methods and any other external attempt failing the check. Only the exact `example.com` A request is answered with synthetic responses; deterministic modes never continue a provider request. A later blocked query reports failure, after which subnet, text and banner actions still work locally. The default run makes **no real provider connection**.
- Full-edition DNS transitions are checked in the same page. Each case first establishes a visible `192.0.2.1` answer, submits again through a held response released by a bounded barrier, and verifies that the old answer, table and copy/download controls disappear while pending. Completed `Status 0` with empty `Answer`, `Status 3` NXDOMAIN and `Status 2` fixtures (each echoing `Question: [{name: "example.com", type: 1}]`) yield exact distinct statuses, a completed-query panel, no answer rows and byte-exact CSV downloads matching that query with no stale data.
- Full-edition DNS failures show distinct alerts for HTTP 503 and an HTTP 200 response with a mismatched `Question` name. Neither leaves a completed query, table or exports. The cancellation case arms a `requestfailed` listener before clicking Cancel, verifies `net::ERR_ABORTED` for the held request, then releases the held success. The status must stay `Lookup cancelled.` with no table or exports until a fresh lookup succeeds.
- Every deterministic DNS case ends on exactly its script. The counts asserted inside a case are read before the runner's final 400 ms observation pause, so after that pause the runner totals again: raw browser request events at the provider endpoint and intercepted attempts must both equal the scripted GET count (two for the explicit-action case, then six, four and three), every raw event must be the exact GET query, and any attempt beyond the script is aborted as `aborted-unscripted` and fails the case. A late retry therefore fails even when every visible outcome is correct. The opt-in real provider run keeps its own single check.

## Real DNS provider check

Run separately with the explicit `--dns-online` flag and the same required environment. This mode verifies artifact identity and performs one real Cloudflare query for the fixed public `example.com` A record. Only that provider endpoint may connect; any unexpected raw request fails the check. It is intentionally not a fallback for a failing fixture run, and success does not replace the deterministic suite.

```bash
# Set the same required environment as above, then:
node tests/editions/releaseEditions.test.js --dns-online
```

## Release evidence still required

This runner covers every route but only representative actions. A full action pass for all 25 local tools (or the current manifest's local inventory after later additions), visual/accessibility checks, downloads other than the DNS CSV, DNS deadline/stale-response behavior and Docker qualification remain separate release requirements. Record their evidence alongside this report. Unit/component tests cover the detailed DNS state machine; this runner does not duplicate them.

## DNS negative controls

Use disposable copies of the runner for the following checks. Keep the expected UI outcomes fixed and record which assertion fails in each copy.

1. Return HTTP 503 in place of the empty reply. The expected empty status must fail to appear.
2. Return the prior success in place of the malformed reply. The expected invalid-response alert must fail to appear.
3. Simulate a skipped cancellation. In the cancellation case, replace the block from `const requestfailed =` through the first `heldSuccess.release();` inclusive with the following code. This replaces the Cancel click and the abort checks together.

   ```js
   const finished = page.waitForEvent('requestfinished', {
     predicate: request => request.url() === expectedQuery,
     timeout: 10_000,
   });
   heldSuccess.release();
   await finished;
   await page.getByRole('table', { name: 'DNS answers' }).waitFor();
   result.completedBeforeAssertion = true;
   ```

   Require `completedBeforeAssertion: true` in the report and a failure at the unchanged `Lookup cancelled.` status assertion. A timeout waiting for the request or table invalidates this control.

Run the unmodified candidate twice with fresh reports after the controls. Both runs must pass.

The final provider total is sensitivity-checked with a late-retry control. In a disposable copy of this runner, leave every assertion of the cancellation recovery case unchanged and append directly after its final count check:

```js
await page.evaluate(url => { setTimeout(() => fetch(url).catch(() => {}), 70); }, expectedQuery);
```

The matching GET is issued 70 ms later, inside the final observation pause, after the three allowed requests; the rejected fetch is caught, so no other observation changes. Before the repair the runner recorded four intercepted GETs, the fourth `aborted-unscripted`, and still passed. The repaired runner must fail the same mutation for the extra attempt alone: raw 4 and intercepted 4 against 3 scripted GETs with one unscripted attempt, while every visible outcome stays correct. Focused copies may select the artifact identity and cancellation cases by name; the candidate itself is never filtered. Record the outcome of both copies.

For spec 1.3 and later, route discovery follows the supplied manifests automatically. Update the subnet action selector/assertions when its UI changes, and add meaningful cloud-planning/export fixtures rather than weakening the existing split/join check. Run against each required archive/image surface; one passing pair does not qualify other packaging surfaces or production.

Privacy fixtures deliberately use `example.invalid` or local dummy paths. They are intercepted and aborted, but any attempt still fails. A pre-repair build is expected to fail these probes; only a passing run against rebuilt artifact bytes can qualify a renderer repair.

## Planner qualification

The full runner also qualifies the planner on both editions. To run only
its cases, pass `--subnet-planner` to the same Node command above. It still
checks both served artifacts' file hashes and uses the same fresh browser
contexts and request interception. Default Vitest excludes both opt-in files.

Optionally set `OPS_PLANNER_EVIDENCE` to a writable scratch directory for the
downloaded JSON, CSV, standalone SVG, and the actual paginated PDF of the
1,024-leaf fixture. The harness also covers malformed/oversized imports,
invalid plans, all profiles, focus and map/table selection at 320, 768 and
1440 CSS pixels. Run headed print-preview and browser-zoom checks separately.
