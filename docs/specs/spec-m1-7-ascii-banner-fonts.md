---
title: "1.7 ASCII Banner bundled fonts"
description: "Repair browser banner generation with six lazy bundled figlet fonts and browser proof"
date: "2026-12-05"
version: "0.1"
status: "merged"
tags:
  - type: specification
  - domain: [developer, testing]
  - tech: [javascript, react]
related_documents:
  - "[Specifications index](README.md)"
  - "[Repository instructions](../../AGENTS.md)"
  - "[Issue 20](https://github.com/vintagedon/ops-toolbox/issues/20)"
  - "[1.5 BOM paste and test reliability](spec-m1-5-bom-paste-and-test-reliability.md)"
---

# 1.7 ASCII Banner bundled fonts

Approved for execution in Don's December 5 restart instruction; independent spec review completed the same day. This document defines the bounded repair for issue #20. The dispatch record freezes this revision and its hash. Gate commits stay local for operator review.

## Objective and evidence

Typing text at `/ascii-banner` must produce a banner in every offered font in the built browser application, using only shipped assets. The six fonts are Standard, Big, Slant, Banner, Block and Doom, in that order.

Issue #20 records that production requests `/fonts/<name>.flf`, receives the SPA HTML fallback, and silently retains the output placeholder. At reviewed source `a034c8203f09172f4822c2b67c241698751e54f5`, `src/lib/asciiBanner.js` calls figlet without registering fonts; `getAvailableFonts()` falls back to six names, while the component catches generation failure and clears output. Node tests can pass because figlet's Node entry reads font files from its installed package. This is not proof of browser rendering.

The installed lockfile resolution is figlet 1.12.0. Its package contains all six `figlet/importable-fonts/<Name>.js` modules, exports `figlet/browser`, and supports `parseFont` and `fetchFontIfMissing: false`. Use these existing capabilities without a dependency upgrade.

## Execution environment

| Item | Value |
|---|---|
| Branch | `task/1-7-ascii-banner-fonts`, isolated from current main after this reviewed spec is present; record the actual base SHA |
| Tracking | Existing [issue #20](https://github.com/vintagedon/ops-toolbox/issues/20); do not open a duplicate |
| Toolchain | Node 22 satisfying `>=22.12.0`, npm 12.0.2; record exact versions. Use `npx -y -p node@22 -p npm@12.0.2 -- <command>` where needed |
| Network | Dependency installation only; browser qualification permits the chosen local build origin and blocks every other HTTP(S) origin |
| Closeout | Local commits and sealed worklog; operator reviews before any push or PR operation |

## Scope

### Modify or create

- `src/lib/asciiBanner.js`: browser-compatible figlet import, fixed supported-font list, lazy loaders and registration before rendering.
- `src/tools/AsciiBanner.jsx`: only if necessary to consume the canonical font list; preserve request lifetime guards and existing UI behavior.
- `tests/lib/asciiBanner.test.js`: real bundled-font coverage, exact supported list and unsupported-font behavior.
- `tests/lib/asciiBanner-loading.test.js` (new): isolated loading-failure and concurrent-load checks.
- `tests/tools/AsciiBanner.test.jsx`: menu agreement and relevant regression coverage; retain A1, A2, U1 and U2.
- `scripts/ascii-banner-smoke.mjs` (new): repeatable browser checks against a supplied base URL.
- `docs/apps/tool-reference.md`: only correct the ASCII Banner font availability description if needed.
- This spec (status and amendments), `docs/specs/reviews/review-m1-7-ascii-banner-fonts.md` and `work-logs/worklog-YYYY-MM-DD-ascii-banner-fonts.md`.

### Do not touch

Dependency manifests or lockfile, Vite configuration, routing/registry entries, other tools, deployment files, `.github/workflows/`, Cloudflare settings, analytics settings, palette/font/theme systems, and shared clipboard/debounce primitives. No CDN, font service, backend, new `.flf` download endpoint or service worker. No additional fonts or UI redesign.

## Frozen behavior

- `getAvailableFonts()` remains synchronous and returns a fresh array containing exactly the six supported names. It must not enumerate the host filesystem or advertise unbundled fonts. The dropdown and six preset buttons agree.
- `generateBanner(text, font = 'Standard', options = {})` remains asynchronous and resolves a string. Preserve empty input handling, default width 80, the existing width options and `horizontalLayout` forwarding.
- Import the browser figlet entry so the same implementation is tested locally and bundled. Configure missing-font network fallback off. Use an explicit mapping of the six names to literal dynamic imports of `figlet/importable-fonts/<Name>.js`; await the imported module's default font data and `parseFont` registration before `figlet.text`.
- Reject an unsupported name before figlet or a network fallback is called. Reject failed imports/registration through the existing promise failure path. Do not silently substitute another font or report a successful empty banner for nonempty supported input.
- Reuse an in-flight/successful registration per font; a failed application-level load must not permanently poison its cache. Different-font loads remain independent.
- Keep the route lazy loaded. Font data must be outside the initial application bundle and loaded on demand. The empty initial render may load Standard; it must not load the other five fonts before selection.
- Preserve 300 ms shared debounce, 50-character limit, width bounds 40–200, Default/Full/Fitted layouts, copy, download, counts, and the effect's stale-result/unmount guard. Tests must still detect a state setter called after unmount.

## Gates

Each gate has one local commit and a worklog checkpoint. Record data decisions before architecture changes. Do not push, open/mark ready a PR, merge, or close issue #20 during execution.

### Gate 1.7.1: Bundled font contract and generation

1. Record the base SHA, toolchain, locked figlet version and six available font module paths. Run the existing focused suites to distinguish their Node success from the browser failure reported in #20.
2. Add tests asserting the exact supported list and fresh-array behavior; exercise all six real font modules with nonempty `Hi` output and line breaks. Include empty input, width and layout forwarding, and unsupported names (including an inherited-object name such as `constructor`). These tests must use the browser figlet implementation, with unexpected `fetch` calls failing the test.
3. Add an isolated import/registration failure test, asserting rejection and no fallback request. Test concurrent calls for one font and independent calls for two fonts; verify a successful retry after an injected transient loading failure. Keep at least one suite entirely unmocked for real font data and rendering.
4. Implement the fixed list, lazy mapping and registration lifecycle. Record failing-before/passing-after evidence for the new browser-path tests.
5. Run `npm run test -- tests/lib/asciiBanner.test.js tests/lib/asciiBanner-loading.test.js tests/tools/AsciiBanner.test.jsx` under the specified toolchain.

**Pass:** all six real fonts render; the exact offered list is stable; no test relies on installed `.flf` disk reads or remote font fallback. Missing-font rejection is tested separately from successful bundled rendering.

**Commit:** `fix(ascii): bundle supported banner fonts (1.7.1)`.

### Gate 1.7.2: Built browser qualification

1. Add `scripts/ascii-banner-smoke.mjs`, using a browser supplied by the execution environment without saving a new project dependency. Accept a base URL argument; fail nonzero with a named check on any failure. Run against fresh `npm run build` output served locally with the app's SPA fallback.
2. Use Chromium in a fresh context with cache/service workers disabled. Allow only the selected local origin for HTTP(S) and record attempted requests; actively abort off-origin HTTP(S) requests and any `.flf` request, and fail if either is attempted. Permit local `blob:`/`data:` resources, including the download's object URL; these are not external HTTP requests. Record page and console errors and assert both empty.
3. Open `/ascii-banner`, type `Hi`, and assert actual nonempty ASCII output replaces the placeholder. Select all six fonts through the dropdown, verifying the selected value and output for each against independently computed expected output from the corresponding real font data. Exercise preset buttons too; merely finding a heading or a nonempty previous result is insufficient.
4. Exercise width/layout changes and input clearing; check the counters against the displayed output. Verify clipboard contents and downloaded `banner.txt` match it. Confirm the 50-character limit and existing width bounds. Use granted clipboard permission for the local test origin where Chromium requires it.
5. Run A1/A2/U1/U2 unchanged in purpose. Add a menu assertion matching the fixed six-item list and prove rapid font/text changes do not leave an older result visible.
6. Inspect a diagnostic build made with `vite build --manifest`, using the same Node/npm toolchain, then rebuild normally for final checks. Record manifest/chunk evidence that the ASCII route remains lazy, all six local font modules reach output assets, the initial application graph does not eagerly include them, and no unselected font data is fetched on initial route entry. Archive the request list and output checks in the review record; do not commit `dist/`.
7. In a disposable scratch copy, suppress Standard's registration or remove its emitted font chunk. The smoke check must fail on real output or the missing asset. Restore/rebuild and repeat successfully; a network-request-only detector is insufficient.

**Pass:** all six fonts render in the built browser app with the external network blocked and local origin available. Record this as local/offline-network qualification, not a literal browser offline-mode claim: an uncached local application still needs its local server. No runtime `/fonts/*.flf` fetch is attempted.

**Commit:** `test(ascii): qualify bundled fonts in browser (1.7.2)`.

### Gate 1.7.3: Local closeout and handoff

1. In a clean checkout of the implementation commits, run `npm ci`, `npm run test`, `npm run build`, and the browser smoke against that build under Node 22/npm 12.0.2. Record commands, exact versions, counts, base/final SHAs and browser version.
2. Check the final diff against the allowlist; dependency files and workflows are unchanged. Preserve request lifetime mutation sensitivity from 1.5; record any existing unrelated failures without repairing them in this task.
3. Complete the review record, append and seal the worklog, and prepare a PR body containing `Closes #20`. Leave all commits local for operator review; the issue remains open until authorized integration.

**Commit:** `docs(ascii): record local font qualification (1.7.3)`.

## Separate deployment and privacy acceptance

This repair can pass locally while production still has independently injected edge analytics. Report any Cloudflare/edge analytics observation separately with its evidence; do not change zone settings or block this bounded local font repair on that external work. Do not claim the live privacy check, production deployment, edition air-gap qualification, CI run, or issue closure passed on the strength of local tests.

After separately authorized push/deployment, the operator verifies the deployed source stamp and repeats the six-font browser check against that exact build. Live network/privacy acceptance remains separate and records any off-origin request honestly.

## Executor choices

The private cache/helper structure, concise test fixtures, smoke output formatting and worklog wording are implementation choices. The six-font set, lazy loading, no-upgrade constraint, real-browser proof, error/race behavior, scope boundaries and local-only closeout are frozen.


## Local execution outcome (2026-12-05)

Gates 1.7.1–1.7.3 completed locally under direct Codex execution. Clean install,
658 tests, build and 19 Chromium checks passed; missing-font and request lifetime
mutations failed as required. See the [review record](reviews/review-m1-7-ascii-banner-fonts.md)
and [sealed worklog](../../work-logs/worklog-2026-12-05-ascii-banner-fonts.md).
Commits remain local for operator review; issue #20 and deployment/live privacy
acceptance remain pending separately authorized integration.

## December 5 publication acceptance

PR #24 merged as `4d5b703`; issue #20 is closed. See the [dated hosted acceptance](reviews/review-publication-2026-12-05.md) for six-font production proof and the outstanding public Cloudflare privacy exception. Earlier local-only statements describe the original execution boundary.
