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

## Gate 1.1.2 — theme adapter and semantic colors

Base: `3025580`. Exact Sentinel merge parents verified as baseline `a5e64fd` plus
reviewed `a209fae`; merge tree equals the reviewed tree. Pinned token SHA256:
`b33d3c58c3a1c25c1be737df421abef2e4f0f03ab75788a5e72ef04451c92896`.
The copied file is byte-identical; adjacent attribution includes upstream MIT
license. No later upstream source adopted.

Light/Ember/Sea/System implemented, Sea default, Dark/Slate migrate to Ember,
System persists literally and tracks OS changes. Pre-paint/bootstrap and hook
agree even with blocked storage. Both theme attributes are mirrored.
Settings supports arrow-key theme selection and Escape focus return.

Native Codex worker implemented the bounded theme files while root prepared
independent build/category tests and browser qualification. Completion commits
remain gate-ordered. The isolated gate2 snapshot contains only base3025580 plus
the37-file theme manifest, excluding all parallel workspace files.

Validation (parity toolchain):

- Focused theme/settings/semantic-color tests: initial19 failures; an extra
  System-transition regression failed before its fix; final24/24 pass.
- M3 disposable-copy legacy `dark` resolution: exactly3 migration tests fail.
- `rg -n '(text|bg|border|ring)-(black|white)' src`: exit1 (expected absence).
- Isolated theme-only `npm run build`: exit0,27routes.
- Chromium156.0.8078.4, executable recorded in `gate2-browser/matrix.json`;
  Playwright1.64.0-beta-1791568591000 using the existing ML01a installation.
- Theme-only browser32cases across representative home/TextTransformer/Subnet/
  Password, Light/Ember/Sea plus both System OS preferences, Mono/Comfortable
  and forced-colors/reduced-motion: pass, no exceptions or external requests.
- Rendered text pairs all>=4.5 after repairing the default input placeholder
  color (initialLight2.37/Sea1.73). Screenshots and keyboardfocus proof saved.
- Modeled control/focus/status matrix: minimum text4.6615:1, control3.4415:1.
  Status fills retain upstream values; qualified standalone text aliases use
  Ember chart5/chart1 and Sea chart3, with primary text on tinted panels.

Evidence: `theme/` tests, M3, pair calculations and owned-file manifest;
`gate2-isolated-build.log`; `gate2-browser/{matrix,contrast}.json` and screenshots.
The first browser color reader mishandled modern CSS `color(srgb)`; its invalid
results were retained, corrected by reading actual canvas pixel RGBA, and rerun.
Gate2 locally verified. Final combined workspace qualification remains open.
