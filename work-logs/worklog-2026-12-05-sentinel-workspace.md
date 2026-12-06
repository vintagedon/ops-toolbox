---
title: "1.1 Sentinel workspace execution"
date: "2026-12-05"
status: "executing"
tags:
  - type: worklog
  - domain: design-system
---

# Sentinel workspace — task #29

## Dispatch

Don: “Yes to all five. Approved, merge Sentinel and start 1.1.” (December 5,
2026, America/New_York). This authorizes implementation, with local gate commits;
Ops publication/merge remains a later operator decision.

- Issue: https://github.com/vintagedon/ops-toolbox/issues/29
- Host: ml01a; checkout: `/home/crainbramp/.codex/worktrees/ops-workspace/ops-toolbox`
- Branch: `task/1-1-sentinel-workspace`
- Ops base: `6edf9735de248606fe09b26c08db220af8228c65`, including font repair 1.7.
- Spec: v0.6; package contract v0.2. Worklog checkpoints are the execution ledger.
- Accepted Sentinel PR #9 merge: `f6fb656ca8cffb398063f757b658712763b9aa08`.
  Expected reviewed head: `a209faeb02a20907d9ec548440c5333798f11fba`.
  Acceptance: https://github.com/vintagedon/sentinel-website-framework/pull/9#issuecomment-7450368156
  supersedes historical pending ES-01–ES-05 rows. No later Sentinel source adopted.
- Parity PATH: `/home/crainbramp/.npm/_npx/473ac71a44ac062e/node_modules/.bin`;
  actual Node `v22.23.5`, npm `12.0.2`. `npm ci`: exit 0, lockfile unchanged.
- Evidence: `/opt/agents/scratch/tmp/ops-workspace-evidence/`.
- The primary checkout and the reviewed DNS/planner preparation stay untouched.

## Gate 1.1.1 — data and route contract

Base: dispatch SHA above. Implemented `filterTools(entries, options)`,
`isLocalOnly(tool)`, `validateToolEntries(entries)`, and
`getCategoryRoutes(entries)` in the pure `toolFilters.js` module. Options are
`query`, `category`, `localOnly`; route objects are `{category, slug, path}`.
Validation rejects malformed capabilities, duplicate identities/paths, reserved
category routes and empty/colliding category slugs. Existing registry helpers
remain compatible. All discovery must import the selected `toolRegistry.js` seam.
This helper API is the handoff to 1.4.

All baseline IDs, paths and categories are unchanged, pinned in a baseline fixture;
future additions are allowed. No live inventory or capability values changed.

Commands (parity PATH above):

- `npm run test -- tests/lib/toolRegistry.test.js tests/lib/toolFilters.test.js`
  before implementation: exit 1, new module absent (`gate1-red.log`).
- Same command after implementation: exit 0, 47/47 tests (`gate1-green.log`).
- Disposable-copy M1 changes local AND offline to OR: exit 1, exactly three
  capability cases and composed local-only test fail (`M1.log`).
- Disposable-copy M2 admits category subpaths: exit 1, both reserved subpath
  tests fail (`M2.log`). Production source was never mutated.

Changed: filter module/tests, registry metadata docs/baseline tests, library README,
spec dispatch issue pointer and this worklog. Gate locally verified; theme and
workspace qualification remain open.
