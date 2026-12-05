---
title: "Worklog: 1.7 ASCII Banner bundled fonts"
description: "Local execution evidence for the six-font browser repair"
date: "2026-12-05"
status: "in-progress"
tags:
  - type: worklog
  - domain: [developer, testing]
spec: "docs/specs/spec-m1-7-ascii-banner-fonts.md"
---

# 1.7 ASCII Banner bundled fonts

## Authority and baseline

Don approved direct Codex execution of reviewed spec 1.7. Branch
`task/1-7-ascii-banner-fonts`, worktree `/opt/agents/repos/ops-toolbox-task-1-7`,
base `dcca973` (reviewed spec commit). Tracking: issue #20. No push, PR operation,
merge, deployment or external privacy acceptance is part of this execution.

Toolchain: Node **22.23.5**, npm **12.0.2**, provided by the existing
`/home/crainbramp/.npm/_npx/473ac71a44ac062e/node_modules/.bin` PATH.
Locked figlet **1.12.0** supplies `importable-fonts/{Standard,Big,Slant,Banner,Block,Doom}.js`.

## Gate 1.7.1: Bundled font contract

Data decision first: expose exactly Standard, Big, Slant, Banner, Block and Doom,
in that order; reject all other names, including inherited object keys. Each
call receives a new font-name array. Font data comes from the locked package.

Implementation uses `figlet/browser`, disables missing-font fetch, and awaits
literal per-font imports and registration. A private promise map shares pending
and successful registrations and discards failed registrations for retry.
The existing component request lifetime and controls are unchanged.

Validation on 2026-12-05:

- Original focused suites: **19/19 passed**. Their success did not establish
  browser availability: the old Node import could load installed `.flf` files.
- New tests before implementation: **5 failed / 23 passed**. Failures covered
  exact menu, missing-name rejection and registration fault propagation.
  The library's Node entry mutates shared figlet internals, so importing its
  browser entry alongside the old code alone was not an isolation guarantee.
  The production implementation now imports only the browser entry; a built
  browser smoke is still required at gate 1.7.2.
- After implementation: **28/28 passed**, 3 files, command:
  `npm run test -- tests/lib/asciiBanner.test.js tests/lib/asciiBanner-loading.test.js tests/tools/AsciiBanner.test.jsx`.
- Real fonts render with fetch forbidden; empty input, default font and all
  layouts/width forwarding pass. Isolated tests cover failed registration and
  retry, one pending font shared by two requests while another completes, and
  rendering error propagation. A1/A2/U1/U2 remain passing.

Logs: `/opt/agents/scratch/tmp/ascii-17-{baseline,red,green}.log`.
Gate commit: `fix(ascii): bundle supported banner fonts (1.7.1)`.

## Gate 1.7.2: Built browser qualification

Gate 1.7.1 commit: `8ba7c43`. Data/asset proof: the diagnostic Vite manifest
shows six separate local font chunks and a lazy ASCII route outside the initial
static graph. No dependency or Vite configuration change was needed.

A normal build then passed, producing 27 prerendered routes and metadata. The
new `scripts/ascii-banner-smoke.mjs` accepts a base URL and an externally
provided Playwright module. Chromium **156.0.8078.4** passed **19 checks**:
all fonts through dropdown and presets, width/layout, exact output/counters,
50-character limit, rapid changes, clipboard, text download, clearing behavior,
and absence of page/console errors or forbidden HTTP(S)/.flf attempts. The
request list and chunk/output table are retained in the review record.

Smoke development corrected two test assumptions without changing production:
wait for the effect-populated font menu; preserve figlet's empty line-height
output instead of expecting an empty string/placeholder.

A disposable built copy without the Standard chunk failed the first actual
output check (404/output timeout); restoring its exact bytes made all **19**
checks pass again. Lifetime mutations in a disposable source export retained
1.5's detector sensitivity: M3 fails A1/A2/U1/U2; M4 passes A1/A2 and fails U1/U2.
The original component hash is unchanged. Updated focused suites: **29/29**.

Evidence: `/opt/agents/scratch/tmp/ascii-17-manifest.json`,
`ascii-17-browser.json`, `ascii-17-mutation-browser.json`,
`ascii-17-mutation-restored.json`, `ascii-17-M3.log`, `ascii-17-M4.log`,
`ascii-17-focused-gate2.log` in the same scratch directory.

Gate commit: `test(ascii): qualify bundled fonts in browser (1.7.2)`.
