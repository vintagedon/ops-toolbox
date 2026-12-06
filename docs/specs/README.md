---
title: "Weekend release specifications"
description: "Reviewable scope and execution order for the next Ops Toolbox release"
date: "2026-11-14"
status: "draft"
tags:
  - type: directory-readme
  - domain: architecture
---

# Weekend release specifications

These bounded specifications distinguish delivered work from the remaining release
package. The December 5 instruction authorizes hardening 1.1, 1.3 and 1.4 together
and moving repairs and CI alongside it. See the [shared integration contract](release-package-contract.md). The operator selected a workspace with
persistent navigation, multifunction pages, Sentinel styling, a Text Transformer,
cloud subnet planning, and separate full and air-gapped releases. Details below
are proposed defaults for review. Spec numbers identify work, not a product version.

| Order | Specification | Result | State |
|---|---|---|---|
| 1 | [1.0 Dependency maintenance](spec-m1-0-dependency-maintenance.md) | Qualify major upgrades left after compatible closeout fixes | Merged ([#13](https://github.com/vintagedon/ops-toolbox/pull/13), `069a9e7`); D1 and W1 to W3 in its [review document](reviews/review-m1-0-dependency-maintenance.md) are closed by [hosted CI acceptance](reviews/review-publication-2026-12-05.md) |
| 2 | [1.2 Text Transformer](spec-m1-2-text-transformer.md) | Ordered text operations with original/input/preview and safe file handling | Merged ([#16](https://github.com/vintagedon/ops-toolbox/pull/16), `6262e00`) at spec v0.6 |
| 3 | [1.5 Paste BOM fidelity and test reliability](spec-m1-5-bom-paste-and-test-reliability.md) | Imported BOM survives a paste; passphrase and ASCII Banner tests stop flaking (#14, #15) | Merged ([#21](https://github.com/vintagedon/ops-toolbox/pull/21), `a034c82`), spec v0.3; #14, #15 and #19 closed |
| 4 | [1.6 CI workflow](spec-m1-6-ci-workflow.md) | Pinned actions and runner, plus a Docker image that is built, run and smoke-tested in CI (closes D1) | Merged ([#23](https://github.com/vintagedon/ops-toolbox/pull/23), `92ecaa5`); [hosted Docker, deployment and cleanup acceptance](reviews/review-publication-2026-12-05.md) recorded; #22 closed |
| 5 | [1.1 Sentinel workspace](spec-m1-1-sentinel-workspace.md) | Persistent navigation, useful front page, coherent themes and capability filters | v0.6 hardened package: console layout/search/categories; waits on Sentinel PR #9 repair, acceptance and merge |
| 6 | [1.4 Release editions](spec-m1-4-release-editions.md) | One codebase, full and air-gapped artifacts, first connected DNS tool | v0.5 hardened package: full/airgap artifacts and DNS; final integration follows 1.1 |
| 7 | [1.3 Cloud subnet planner](spec-m1-3-cloud-subnet-planner.md) | Local provider-aware IPv4 planning, visual map and reusable exports | v0.4 hardened package: extends the existing subnet route in both editions; final integration follows 1.4 |
| Parallel repair | [1.7 ASCII Banner fonts](spec-m1-7-ascii-banner-fonts.md) | Six bundled fonts with real browser rendering proof | Merged ([#24](https://github.com/vintagedon/ops-toolbox/pull/24), `4d5b703`); [functional production acceptance](reviews/review-publication-2026-12-05.md) recorded; public Cloudflare privacy exception remains; #20 closed |

December 5 package order supersedes the November 22 and November 15 execution
sequencing below. 1.0, 1.2 and 1.5 have shipped. CI 1.6 and font repair 1.7 have also merged
independently through PRs #23 and #24. Sentinel 09b is published on its existing
PR #9 in the other repository; palette acceptance and merge remain pending.
The feature package is hardened together. After contract review, independent DNS/
edition preparation and pure subnet modules may overlap through explicitly labelled
partial `-prep` checkpoints, without completing dependent integration gates. Final
feature integration remains **1.1 workspace → 1.4 editions → 1.3 planner**. 1.1 implementation still
requires the accepted Sentinel PR #9 merge SHA; font repair must land before its
final all-tools action check. No new tool is counted for the upgraded subnet route.

[Package review](reviews/review-release-package-2026-12-05.md) records the shared
interface and qualification checks. Current run evidence belongs in each spec's
worklog and dispatch record, not a second live status table here.

Triad review (Claude, 2026-11-15) hardened 1.0 and 1.2 for dispatch after GPT
review and carried its findings into 1.1. The November 4 central blank line
remover spec was retired in favor of 1.2.

After approval, open one GitHub issue per dispatched spec, use
`task/1-<minor>-<slug>`, commit each gate, append its worklog, and, after operator
review of the local branch, open a PR with `Closes #N`. Run from current main. These documents remain in-repo and iterate;
historical central specs remain untouched. Dispatch does not implicitly authorize
workflow changes, publication, or merges beyond the operator's stated scope.

The closeout worklog records the current branch repair and dependency exceptions.
Spec 1.0 preceded new functionality because outstanding upstream fixes crossed major
versions, and spec 1.2 shipped on the current shell (operator decision, 2026-11-15)
for spec 1.1 to restyle with every other tool. Full and air-gapped editions are decided (operator, 2026-11-14, restated
2026-11-15); DNS Lookup ships first (operator, 2026-11-15 05:07). Preserve existing tool routes throughout; multifunction pages
are a direction for useful consolidation, not an instruction to rewrite all tools.

## Design decisions carried forward

- Retain React, pure computation modules, lazy tools, bundled fonts and semantic
  tokens. Consume Sentinel's merged foundations through a small React adapter.
- Theme menu: Light, Ember, Sea and System, with Sea as the default (decided
  2026-11-15). Ember and Sea come from Sentinel spec 09. High-Contrast Slate and
  plain Dark leave the menu; Moss stays out of it.
- Local-only is a capability filter in the full edition. Air-gapped is a tested
  distribution with connected code omitted, not just a hidden menu item.
- Cloud planning means provider rules, sizes and reserved addresses. It needs no
  cloud login or live account import and belongs in both editions.
- DNS Lookup is the first connected tool (operator, 2026-11-15 05:07). No model
  service or paid API is included in this release.

## References and later candidates

[Sentinel](https://sentinel.donfather.site/) supplies the design contract;
[theme guidance](https://sentinel.donfather.site/foundations/themes-colors/) informs
palette work. [CodeBeautify](https://codebeautify.org/) is a selective feature
reference, not a catalog to reproduce. Prefer Text, Structured Data, and Network
workspaces over dozens of one-action pages.

Later candidates: JSON/JSONL validation and conversion, CSV/TSV transformations,
token estimates with an explicitly named tokenizer, context-budget calculations,
and prompt/message inspection. Do not promise exact model billing from a generic
character estimate. These candidates are not acceptance requirements for 1.0–1.4.

**Mermaid chart presentation (roadmap, 2026-12-06).** Revisit the rendered
diagram inside the approved workspace. Review node and group styling, connector
and label readability, and preview fit using the default network sample across
themes. Check the same diagram in SVG and PNG exports. The existing editor and
preview layout stays in place. This is a separate visual follow-up after the
edition release, not a blocker for 1.4 or 1.3.
