---
title: "1.7 ASCII Banner local qualification"
description: "Bundled font, browser and request-lifetime evidence for operator review"
date: "2026-12-05"
status: "completed-locally"
tags:
  - type: reference
  - domain: [developer, testing]
related_documents:
  - "[Repair spec](../spec-m1-7-ascii-banner-fonts.md)"
  - "[Worklog](../../../work-logs/worklog-2026-12-05-ascii-banner-fonts.md)"
---

# ASCII Banner local qualification

The repair bundles exactly Standard, Big, Slant, Banner, Block and Doom from
locked figlet 1.12.0. Source base is `dcca973`; gate 1.7.1 is `8ba7c43`.
No dependency, workflow or component lifetime change is included.

## Browser and asset evidence

Node 22.23.5 / npm 12.0.2; Chromium 156.0.8078.4, supplied by the installed
Python Playwright driver (playwright-core 1.64.0-beta-1791568591000).
The diagnostic `npm exec -- vite build --manifest` showed the following assets.

| Font | Local lazy asset | Characters for `Hi` |
|---|---|---:|
| Standard | `assets/Standard-Bmc1rRgB.js` | 65 |
| Big | `assets/Big-DCNzhKR0.js` | 95 |
| Slant | `assets/Slant-BCct-Uae.js` | 77 |
| Banner | `assets/Banner-D972lUyM.js` | 95 |
| Block | `assets/Block-C_inuWia.js` | 127 |
| Doom | `assets/Doom-D5VrnIkI.js` | 79 |

The initial static graph is `index.html` plus `_rolldown-runtime-COiEfhsA.js`.
`src/tools/AsciiBanner.jsx` is a dynamic entry; all six font modules are its
dynamic imports. None are in the initial static graph. A fresh browser context
requests only Standard before another font is selected.

After rebuilding with `npm run build` (including 27 prerendered routes and
metadata), the smoke passed **19 checks**. Expected output comes directly from
real figlet font modules in the smoke process, bypassing the application loader.
Dropdown and preset controls rendered every font; width/layout, counters,
50-character limit, rapid changes, exact clipboard contents and `banner.txt`
contents passed. Input clearing preserves figlet's existing whitespace/line
height behavior (Doom returns seven newlines), rather than changing it to an
invented zero-line result.

The context blocks service workers, routing disables HTTP cache, and the route
handler aborts off-origin HTTP(S) and `.flf` requests. Local blob/data resources
remain permitted. Page/console errors: **0**. Forbidden attempts: **0**.

Recorded requests, in order (origin `http://127.0.0.1:4177`):

- `/ascii-banner`
- `/assets/index-BeE65DbF.js`
- `/assets/rolldown-runtime-COiEfhsA.js`
- `/assets/index-AfQVAt64.css`
- `/assets/AsciiBanner-t5zVCxg9.js`
- `/assets/useDebouncedValue-MufdBD16.js`
- `/assets/CopyButton-C-hoSRAD.js`
- `/assets/useClipboard-DkJl6Uys.js`
- `/logo.svg`
- `/assets/inter-latin-wght-normal-Dx4kXJAl.woff2`
- `/assets/Standard-Bmc1rRgB.js`
- `/assets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2`
- `/assets/Big-DCNzhKR0.js`
- `/assets/Slant-BCct-Uae.js`
- `/assets/Banner-D972lUyM.js`
- `/assets/Block-C_inuWia.js`
- `/assets/Doom-D5VrnIkI.js`

## Fault and lifetime checks

- Registration failure rejects, retries successfully, and does not cause a
  fallback request. Concurrent requests share one registration; another font
  completes independently. Focused suites: **29/29 passed** across three files.
- Missing-font mutation: in a disposable copy of `dist`, rename Standard's
  chunk. Smoke exits 1 at the first actual-output check, with 404 and output
  timeout; zero forbidden requests alone cannot make this pass. Restoring the
  exact asset makes all 19 checks pass again.
- M3 (all lifetime guards removed in a disposable source export): A1/A2/U1/U2
  all fail. M4 (request ordering retained, unmount ignored): A1/A2 pass, U1/U2
  fail. Original `AsciiBanner.jsx` SHA-256 remains unchanged.

## Replay

Use Node 22/npm 12.0.2, run `npm ci`, `npm run test`, `npm run build`, and serve
`dist` with SPA fallback on a local port. With Playwright supplied externally:

```bash
PLAYWRIGHT_BROWSERS_PATH=/opt/agents/data-storage-write/playwright-browsers \
ASCII_BANNER_PLAYWRIGHT_MODULE=/opt/agents/venv/lib/python3.14/site-packages/playwright/driver/package/index.mjs \
TMPDIR=/opt/agents/scratch/tmp \
node scripts/ascii-banner-smoke.mjs http://127.0.0.1:4177
```

On another host, supply its installed Playwright ESM entry or make the
`playwright` package available to the script; no saved project dependency is
required. The script prints a JSON receipt and exits nonzero on failure.

## Acceptance boundary

These are local build and blocked-external-network results. The local origin
remained available; this is not a browser offline-mode or live privacy claim.
No production build/source stamp, edge analytics, CI run or deployment was
qualified. Issue #20 remains open pending separately authorized integration.


## Clean qualification and operator handoff

A fresh local clone at `eef1d9699f22b245bdc062a0dedca5bd2699652b`,
`/opt/agents/scratch/tmp/ascii-17-clean`, completed `npm ci`, all **658 tests
in 67 files**, `npm run build`, and all **19 browser checks** against its own
build at `http://127.0.0.1:4197`. It remained clean after those commands.
Toolchain: Node 22.23.5/npm 12.0.2; browser Chromium 156.0.8078.4.
The closeout gate changes documentation only; the qualified implementation is
exactly gate 1.7.2. Gate SHAs and log locations are recorded in the worklog.

The install reported two audit advisories (one low, one high); no dependency
updates are in scope and no audit fix was applied. Build retained its existing
large-chunk notice for the broader application. Neither was a test/build failure.

Allowlist review confirmed no change to package manifests/lockfile, Vite config,
workflows, AGENTS.md, route/registry, or `src/tools/AsciiBanner.jsx`. All gates
remain local. This closes the local technical work, not issue #20 or production
acceptance. Operator review and any push/PR/deployment require the separate
integration step.

Proposed PR title: `Fix ASCII Banner with six lazy bundled fonts`

Proposed PR body:

> ASCII Banner previously fetched font files that the deployed SPA did not
> serve, leaving typed text with no banner. Register the six offered fonts from
> local lazy chunks and disable missing-font fetch fallback. Keep the existing
> input, clipboard/download and request lifetime behavior.
>
> Validation: clean Node 22.23.5/npm 12.0.2 install, 658 tests, production build,
> and 19 Chromium checks with external HTTP(S) blocked. Missing-font and lifetime
> mutations fail as expected. Production/privacy acceptance remains separate.
>
> Closes #20

## December 5 publication addendum

The earlier sections and sealed worklog describe pre-publication qualification. PR #24 subsequently merged as `4d5b703` and issue #20 closed. The [publication acceptance record](review-publication-2026-12-05.md) records both production manifests, 184-file verification on each host, all 19 browser checks passing at the Azure origin and all 18 functional checks passing on opstoolbox.dev. The public domain still fails the strict final privacy check because of the edge-injected Cloudflare beacon; settings were not changed. Functional production acceptance is complete; public privacy and edition air-gap acceptance are not claimed.
