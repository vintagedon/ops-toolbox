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
