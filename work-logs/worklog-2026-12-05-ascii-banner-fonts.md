---
title: "Worklog: 1.7 ASCII Banner bundled fonts"
description: "Local execution evidence for the six-font browser repair"
date: "2026-12-05"
status: "completed-locally"
finished: "2026-12-05T12:43:52Z"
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

## Gate 1.7.3: Clean qualification and sealed closeout

Gate 1.7.2 commit: `eef1d9699f22b245bdc062a0dedca5bd2699652b`.
A fresh `git clone --no-hardlinks --single-branch --branch task/1-7-ascii-banner-fonts`
from the local execution repository created `/opt/agents/scratch/tmp/ascii-17-clean`.
It has its own dependency installation, not a linked existing node_modules.

Under Node **22.23.5** / npm **12.0.2**:

- `npm ci`: exit 0; 375 packages installed. The install reported two audit
  advisories (one low, one high); dependency changes are outside this repair.
- `npm run test`: **67 files / 658 tests passed**, exit 0, no unhandled errors.
- `npm run build`: exit 0; 27 prerendered routes and metadata generated. The
  existing application large-chunk notice remains; no bundle warning threshold
  or unrelated tool changed.
- `node scripts/ascii-banner-smoke.mjs http://127.0.0.1:4197`: **19/19 passed**,
  Chromium **156.0.8078.4**, zero page/console errors, zero forbidden requests.
  The clean checkout remained clean after install/test/build/browser commands.

Clean receipts: `/opt/agents/scratch/tmp/ascii-17-clean-install.log`,
`ascii-17-clean-test.log`, `ascii-17-clean-build.log`, `ascii-17-clean-browser.json`.
The review document retains the complete gate-2 request list, chunk names,
output lengths, mutations, commands and proposed PR body containing `Closes #20`.

Final allowlist verification: dependency manifests/lockfile, workflows, Vite
configuration, AGENTS.md, routing, registry and the entire tool component are
unchanged from `dcca9732493fc5bfd659e9d47208aa9b1bb37926`. No source changes follow
clean qualification. The final commit is the documentation-only 1.7.3 gate;
resolve its SHA with `git log -1 --format=%H -- work-logs/worklog-2026-12-05-ascii-banner-fonts.md`.

No push, PR operation, merge, deployment or issue closure occurred. Production
source identity, external edge analytics, live privacy and edition air-gap
acceptance remain unqualified. No implementation gaps remain in the bounded
local repair. Operator review is the next integration step.

Sealed 2026-12-05T12:43:52Z. Gate commit:
`docs(ascii): record local font qualification (1.7.3)`.
