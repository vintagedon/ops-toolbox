---
title: "Release package integration contract"
description: "Shared ownership, parallel development boundaries and qualification for specs 1.1, 1.3 and 1.4"
date: "2026-12-05"
version: "0.2"
status: "reviewed"
tags:
  - type: specification
  - domain: architecture
---

# Release package integration contract

Don authorized hardening 1.1, 1.3 and 1.4 together, with repairs and CI alongside,
on December 5, 2026. This contract preserves the accepted product scope and makes
independent work possible. Spec numbers are work identifiers, not release versions.
The package must pass independent consistency review before feature execution;
the explicit Sentinel prerequisite and final integration gates below remain.

## Shared data and behavior

- `src/lib/toolRegistry.js` remains canonical, data-only metadata. Preserve existing
  IDs, paths and categories. Every admitted tool declares `processingMode` as
  `local`, `remote` or `hybrid`, and `offlineCapable` as a boolean.
- Local-only filtering and airgap admission use the same predicate:
  `processingMode === 'local' && offlineCapable === true`. Missing or invalid
  capability metadata fails validation rather than silently admitting a tool.
  Filtering changes discovery; it does not enforce a network boundary.
- Registry metadata must not import React, connected implementations or provider
  endpoints. Keep lazy component imports separately selectable at build time.
  1.1 supplies pure filtering/category helpers in `src/lib/toolFilters.js`;
  1.4 consumes the same metadata semantics for edition selection.
- Tool routes, category pages, counts, prerendered pages, sitemap and llms metadata
  all derive from the selected edition registry. Home, navigation, search, category
  pages and NotFound suggestions consume one build-selectable registry seam,
  implemented through registry-module replacement/aliasing in the allowed Vite/App
  integration paths. No discovery import may bypass that selection with a full list.
  No manual counts or independent list of connected tools. A generated neutral list of excluded paths may support
  an airgap edition explanation, but is not a searchable tool listing or sitemap.
- Airgap output must omit connected implementations, provider endpoints and their
  imports/chunks. A known connected path can display a local edition explanation.
  An arbitrary unknown path still displays the ordinary not-found view.
- The planner extends the existing `subnet-calculator` entry and URL. It adds no
  second tool and does not increase the count. DNS Lookup adds one full-only entry.
- 1.1 owns semantic theme mapping and shared accessible controls. 1.3 and 1.4 use
  those controls/tokens and existing clipboard/debounce primitives. Pure modules
  remain independent of React, themes and network access except the explicitly
  isolated DNS adapter. No shared dependency upgrade is implied by this package.

## Ownership and parallel boundaries

| Owner | Owns | May proceed before feature integration |
|---|---|---|
| 1.1 workspace | Registry semantics/filter helpers, shell, navigation, categories, theme adapter | Spec hardening; implementation after Sentinel prerequisite |
| 1.4 editions | Edition entry selection, generated build metadata, DNS adapter/UI, archives and images | Provider feasibility, pure parsing/adapter tests, isolated build preparation after contract review |
| 1.3 planner | Existing subnet UI, pure plan/math rules, imports and exports | Pure modules, fixtures, import/export logic after contract review |
| GPT integration owner | Cross-spec contract and conflicts in registry, App, prerender/meta, package/lock files | Review and reconcile shared changes before each integration |

Each implementation has its own worktree and branch. No worker edits another
worker's checkout. Shared-file changes are reviewed in the order below; the
integration owner applies them to the destination's current version. Do not
copy an older whole file over another lane's changes. Claiming a module is
independent does not permit bypassing its spec's Modify list or execution gates.

Authorized pure preparation may use partial local commits and worklog checkpoints
labelled with the relevant gate plus a `-prep` suffix (for example `1.4.2-prep`).
These are not completed gates; retain the one completion commit per gate. Pure
planner import/export logic may be prepared before its UI gate. DNS preparation
may proceed without completing edition admission or shared-helper integration,
which wait for 1.1. Isolated build preparation uses fixtures and owned scripts;
production registry/shell wiring remains with the integration owner. None of these
allowances dispatches any part of 1.1 before its Sentinel prerequisite.

## Integration and qualification

1. **Repairs:** CI 1.6 and font repair 1.7 can be reviewed and integrated separately
   from the feature package. Sentinel 09b repairs PR #9 in its own repository.
2. **Workspace 1.1:** Sentinel PR #9 corrections, review and Don's retained palette
   acceptance must complete; record the full merged SHA. Do not adopt a moving PR
   branch or unrelated Sentinel changes. Review rendered layout/screenshots.
   Include font repair 1.7 before 1.1's final action check across all tools;
   earlier workspace gates may proceed independently.
3. **Editions 1.4:** Integrate onto reviewed workspace main. Build full and airgap
   from one commit/lockfile, inspect the actual emitted dependency graphs/assets,
   and qualify both distributions. The font repair must be included before the
   all-tools offline claim can pass.
4. **Planner 1.3:** Integrate onto reviewed editions main. Preserve the existing
   route and qualify planner imports, exports and map in both editions.

After an upstream merge, record the new base and reconcile the downstream diff.
Run the full existing unit suite and builds plus affected browser, route,
accessibility and edition checks. CI green on an older base is not integration
proof. Default unit tests use self-contained fixtures and must pass without prior
`dist/` output or installed browsers. Actual built-artifact/browser qualification
runs through separately recorded explicit commands; missing prerequisites remain
open evidence, never silently skipped passing tests. Freeze the qualified commit
in each review record; further changes require the checks they affect. Release readiness requires all three feature results
together and both distributions qualified from the same final commit.

## Review, publication and stop conditions

The December 5 instruction authorizes this hardening and moving the bounded
repairs/CI into execution, including parallel work. It does not establish a
standing permission to merge all future work. Executors retain the repository's
local-gate closeout; push/PR/merge follow the actual applicable operator authority.
Do not request the already approved 1.6 workflow change again. Additional release
workflows, public artifact publication and live infrastructure changes are outside
that approval. Local release artifacts and their tests are inside 1.4.

Normal implementation choices and in-scope defects are handled by the assigned
worker and reviewer. Stop only the affected lane for an unmet prerequisite,
scope expansion, incompatible shared contract, failed required qualification or
a decision explicitly retained for Don. Keep independent work moving.

Maintain one evidence-linked worklog per spec. Report the exact delivered commit,
next gate, blocker owner and last observation; distinguish authored, running,
locally complete, reviewed and merged. The dashboard consumes these existing
records; this document does not create a second manually maintained task queue.
