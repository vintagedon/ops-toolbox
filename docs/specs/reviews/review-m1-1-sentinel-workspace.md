---
title: "1.1 Sentinel workspace review"
date: "2026-12-05"
status: "locally-qualified"
tags:
  - type: review
  - domain: design-system
---

# Sentinel workspace — local review

The implementation is locally qualified and independently reviewed. Publication
remains an operator decision; no Ops push, PR, merge or deployment has occurred.

## Delivered behavior

Persistent navigation, mobile dismissal/focus return, a grouped table index,
command-style search, category pages and composed local-only filtering. All 25
tool identities and URLs are preserved. The workspace spans 90% on wide screens;
prose is bounded to 70ch. Light, Ember, Sea and System replace the old menu, with
Sea default and explicit stored-preference migration.

## Provenance and scope

- Ops base: `6edf9735de248606fe09b26c08db220af8228c65`, including font repair 1.7.
- Branch: `task/1-1-sentinel-workspace`; tracking issue #29.
- Accepted Sentinel merge: `f6fb656ca8cffb398063f757b658712763b9aa08`, identical
  to reviewed head `a209fae`. No later upstream source adopted.
- [Don's five approvals](https://github.com/vintagedon/sentinel-website-framework/pull/9#issuecomment-7450368156).
- [Source and MIT license](../../../src/styles/sentinel-attribution.md).
  Copied tokens are byte-identical; SHA256:
  `b33d3c58c3a1c25c1be737df421abef2e4f0f03ab75788a5e72ef04451c92896`.
- Completed gates: data `3025580`, theme `6c2d800`, workspace `1b996ad`.
- Final clean qualification candidate:
  `bf9c6c9b8236417445325a25efcbef6996f01554` (disposable checkout, not delivery
  branch head). Final runtime source matches it; closeout documents follow checks.
- No dependency, lockfile, workflow, deployment, Docker, inventory or computation
  changes. Exactly the two permitted AGENTS sections changed. Tool edits are
  semantic color substitutions. Planner and DNS preparation remain separate.

## Validation

| Proof | Result |
|---|---|
| Clean locked install, Node 22.23.5 / npm 12.0.2 | Pass; checkout remains clean |
| Complete Vitest suite | 704/704 tests, 73 files, no unhandled errors |
| Production build | Pass; 31 routes, 189 files |
| Four required mutations | Each fails its intended tests in disposable copies |
| 31 pages × 3 palettes × 4 widths | 372/372 pass, including 320 and 2560 px |
| System under both OS preferences, Mono/Comfortable | 62/62 pass |
| Forced-colors and reduced-motion representative matrix | 12/12 pass |
| Final wide checks after the 70ch rule | 93/93 pass |
| Real routing, search, settings and mobile keyboard | Pass on final build |
| Native 200% browser zoom | Home, Text Transformer, Subnet and Password pass |
| Representative action in every tool | 25/25 pass on final clean artifact |
| Requests, fonts and browser errors | No off-origin requests or unexpected errors; bundled fonts load |
| Rendered UI text pairs | Measured qualifying pairs at least 4.5:1 |
| Explicit control/focus/status role matrix | Minimum text 4.6615:1; controls 3.4415:1 |
| Home screenshot and social card | Regenerated and visually inspected |

Chromium 156.0.8078.4; Playwright 1.64.0-beta-1791568591000. The early theme
proof used matching headless-shell; workspace/final proofs explicitly use the
installed full Chromium binary. These bounded checks are not a blanket
assistive-technology conformance certification.

Status fills preserve Sentinel values. Qualified foreground aliases and surfaces
are documented in the [contrast standard](../../design/contrast-standard.md).
Placeholder contrast and Regex mobile overflow were repaired and rechecked.

## Independent review

A fresh native Codex reviewer inspected the complete implementation and images,
ran 55 focused tests, and found one P2: Escape failed immediately after opening
mobile navigation while focus remained on its toggle. A new regression failed
first; moving the handler to the enclosing aside fixed it. Unit and browser
Enter→Escape checks pass. The reviewer rechecked that repair and the final 70ch
rule and approved candidate `bf9c6c9` with no remaining actionable findings.

Browser harness synchronization was corrected to await React's route/focus commit
before asserting selection and focus. This changed neither the product nor the
behavior being asserted; the corrected final interaction run passes all 9 groups.

## Evidence and next decision

Durable evidence:
`/opt/agents/repos/work-logs/evidence/2026-12-05-opstoolbox-sentinel-workspace/ops-1-1/`.
The [worklog](../../../work-logs/worklog-2026-12-05-sentinel-workspace.md) records
commands, intermediate failures, review repair and prepared PR text. Evidence
includes matrix JSON, pairs, screenshots, mutations, manifests and logs.

The operator reviews this local result before publication. Hosted CI has not run
for 1.1 because it is unpushed. Integration remains **1.1 → 1.4 → 1.3**.
The previously observed public-host Cloudflare injection is unchanged; the tested
application artifact makes no external request. Sentinel acceptance is recorded
on its merged PR and in portable receipts; Airtable synchronization remains
pending connector availability, without revoking the direct approval.

## Publication authorization and compatibility addendum

Don explicitly approved publication and merge after clean CI/reviews, followed by
production verification and1.4 execution. The local-only hold above is historical
for1.1. Pre-publication review reproduced the Docker smoke's stale home-title
expectation; its literal expected title and source HTML social titles now match
the approved prerendered title. All five smoke assertions remain intact and pass
against real static route output. No workflow or dependency changes were made.
