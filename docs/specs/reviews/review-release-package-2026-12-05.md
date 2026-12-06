---
title: "December release package review"
description: "Bounded scopes and shared integration contracts for 1.1, 1.3 and 1.4"
date: "2026-12-05"
status: "reviewed"
tags:
  - type: review
  - domain: architecture
---

# Release package review

Don authorized hardening these three specifications as one package, with repairs
and CI executing alongside it and parallel work where useful. This review covers
1.1 v0.6, 1.3 v0.4, 1.4 v0.5 and the
[integration contract](../release-package-contract.md). It does not claim their
features are implemented or waive the retained Sentinel/palette prerequisite.

## Disposition

The package is hardened and internally consistent after independent cross-review
and the corrections below. Existing product choices are preserved. Feature
implementation dispatch remains separate from this authoring result; independent
preparatory stages and final integration gates are now explicitly distinguished.
No additional workflow or standing merge authority is created.

A subsequent independent Claude Code review of package commit `72f112d` raised
five preparation/interface concerns. The integration review distinguished
implementation choices from retained prerequisites and added bounded wording:
partial `-prep` checkpoints do not complete gates; DNS preparation may continue
while admission/helper integration waits for 1.1; every discovery surface shares
one build-selectable registry seam; unit fixtures require no prior build/browser;
and legacy absent System preferences follow the Sea default. No 1.1 gate is
dispatched before Sentinel acceptance. The original review and disposition are
retained in the operator's evidence record. The same Claude Code session reviewed
these clarifications and returned clear: no substantive implementation blockers
or contradictions remain. Its two optional wording suggestions repeat the existing
admission prerequisite and self-contained unit-test requirements; neither changes
scope or prevents preparation. This was a read-only specification review, not
feature build/runtime or Sentinel acceptance evidence.

| Review item | Resolution |
|---|---|
| Shared registry semantics | One canonical data-only registry; local-only and airgap both require local processing and offline capability. Existing IDs/routes/categories preserved. |
| Planner counted as a new tool | Planner upgrades `subnet-calculator`; no extra entry/count. |
| Airgap excluded-route contradiction | Generated neutral path metadata may show an edition explanation; connected implementations, endpoints and discovery remain excluded. |
| Parallel preparation blocked on future SHAs | Required integration SHAs/pin may be recorded pending during pure preparation, and must be verified before dependent UI/final gates. |
| New edition output breaks deployment | Existing `npm run build` preserves full output at `dist/`; explicit edition builds use isolated outputs and qualification checks both arrangements. |
| Social card count/privacy mismatch | 1.4 has bounded edition-aware OG generation and checks, using each selected registry. |
| Theme preference migration ambiguity | Explicit `system` persists separately from missing preference (Sea default); stored Ember/Sea survive reload; pre-paint and hook agree. |
| Instruction-file scope | 1.1 permits only approved theme sections; 1.4 enumerates edition/privacy sections. Executor permissions must match these scoped exceptions. |
| Font defect blocks all-tools qualification | Include reviewed 1.7 repair before 1.1's final all-tools action check and 1.4's offline qualification. Earlier independent work can continue. |

## Evidence and limits

Reviewed the current registry, theme hook, tool component paths, build/prerender/meta
scripts, Docker configuration and existing workflow at main `a034c82`. Separate
authors prepared workspace and editions/planner scopes; a reviewer checked their
interfaces and execution prerequisites. The integration owner reconciled findings
and performed the final document checks. Earlier versions remain in Git history.

Validation for this documentation package is frontmatter/link/scope consistency
and `git diff --check`. Application tests/build were not rerun for documentation
changes. Execution specs require their own actual clean build/test, browser,
mutation, accessibility and artifact evidence; this review substitutes for none
of those checks. Historical cloud rule values remain labelled as historical and
must be verified from official sources during 1.3 execution.

## Parallel repairs

- **1.6:** technical review completed December 2; three action SHAs and declared
  inputs verified upstream. Implementation tracks issue #22. Hosted Docker and
  deployment proof remain part of its eventual acceptance.
- **1.7:** independently reviewed existing figlet browser API and all six real
  importable fonts, UI limits and request-lifetime guards. Corrected the 1.5 link.
  Frozen spec commit `dcca973` precedes implementation; issue #20 remains the tracker.
- **Sentinel 09b:** separately reviewed the five residual PR #9 findings. Its
  question guard uses an independently sourced local anchor; Node filesystem
  permissions provide archive-denied portability proof on this host. Palette
  values, original evidence and Don's acceptance cells remain frozen.

Each run has a separate checkout/session and evidence record. Provider failures,
local completion, CI acceptance and merged delivery are distinct states. Current
run status belongs in the worklogs/dispatch records rather than this dated review.
