---
title: "1.3 Cloud subnet planner"
description: "Local IPv4 planning with provider rules, a visual address map and exports"
date: "2026-12-05"
version: "0.4"
status: "reviewed"
tags:
  - type: specification
  - domain: networking
---

# 1.3 Cloud subnet planner

v0.2 (Claude, 2026-11-22, batch approval `recqF2TzzUDjAc4su`) placed final
qualification after 1.4. v0.3 (2026-12-05) hardens that accepted scope for the
December package with bounded ownership, gates and release evidence. This is
specification preparation; it does not itself authorize feature dispatch.
v0.4 (2026-12-05) clarifies partial pure-preparation checkpoints and self-contained
unit-test fixtures without changing UI prerequisites, final integration order or
product scope.

## Outcome and boundary

Extend the existing `subnet-calculator` registry entry, `/subnet-calculator` URL
and `src/tools/SubnetCalculator.jsx` in place. Keep split/join operations, notes
and subnet identity (canonical network/prefix), while improving presentation.
Offer generic, AWS, Azure and GCP planning profiles. This is an upgrade of an
existing tool, not an additional registry entry or tool count. All calculations
are local in both editions; retain `processingMode: local`, `offlineCapable: true`.
There is no cloud account login, import from cloud accounts, provisioning or
resource discovery.

Initial cloud mode supports standard **private IPv4** subnets contained within one
RFC1918 block. Do not claim every provider-supported address range. Reject
non-private ranges in cloud mode with a scope explanation; generic mode retains
full IPv4 arithmetic. IPv6, BYOIP, GCP secondary ranges, service-specific subnet
reservations and account/region quotas are deferred.

The following is the prior draft's rule baseline, not a fresh verification:

| Profile | Standard size rule | Reserved addresses |
|---|---|---|
| Generic | /0–/32 | First/last, except /31 has 2 usable and /32 has 1 |
| AWS | /16–/28 | First four and last one |
| Azure | /2–/29 provider size bound; private-range containment also applies | First four and last one |
| GCP primary | /4–/29 provider size bound; private-range containment also applies | First two and last two |

The prior draft recorded a November 14, 2026 check against
[AWS](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html),
[Azure](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq)
and [GCP](https://docs.cloud.google.com/vpc/docs/subnets). Gate 1.3.1 rechecks these
official sources and bundles source URLs, verification date and rule revision.
Provider prefix bounds and private containment are separate checks: a provider's
minimum prefix does not make a range crossing private blocks valid. No runtime
fetch for rules. The baseline /24 assignable counts are 254 generic, 251 AWS/Azure
and 252 GCP-primary; qualify them against the verified rules. Show total, reserved
and assignable separately, never actual utilization or deployment certification.

## Package ownership and execution

Read [the release package contract](release-package-contract.md) before work.
Spec 1.1 owns registry semantics/filter helpers, shell, themes and categories;
1.4 owns edition selection, manifests and DNS; this spec owns subnet math, plan
state, map and import/export. Independent pure planner work may begin after
contract review. Final UI consumes the merged/pinned Sentinel baseline through
1.1, never unmerged Sentinel changes. Final integration and qualification order is
**1.1 → 1.4 → 1.3**. A standalone planner result is not edition acceptance.

At dispatch, record the issue, approved spec revision, branch, startup SHA,
1.1/1.4 integration SHAs, merged Sentinel pin and toolchain in
`work-logs/worklog-YYYY-MM-DD-cloud-subnet-planner.md`. During authorized independent
pure-module preparation, downstream integration SHAs and the Sentinel pin may be
explicitly **pending**. Record the qualified 1.1 SHA and merged Sentinel pin before
gate 1.3.2 UI integration, and the qualified 1.4 SHA before gates 1.3.4–1.3.5;
pending entries do not block pure preparation or count as satisfied prerequisites. Default execution branch is
`task/1-3-cloud-subnet-planner`; an operator-designated package branch supersedes
that default. Keep gate commits local, each referencing `1.3.N`, with an appended
worklog checkpoint. Authorized pure import/export logic may be prepared before
gate 1.3.2 UI integration. Record partial preparation with gate-labelled `-prep`
commits/checkpoints, without marking the whole gate complete; retain one completion
commit per gate. The package integrator adjudicates shared-file changes before
they are applied; do not overwrite another task's edits.

Use Node 22 (at least 22.12.0), npm 12.0.2 and the committed lockfile; run `npm ci`,
`npm run test` and edition builds in a clean checkout at qualification. Record
actual versions and commands, not assumed machine defaults. Reuse the available
browser/test infrastructure. A missing browser or runtime is an evidence gap,
not a passed gate. Default unit tests use self-contained fixtures without prior
`dist/` output or installed browsers; actual built-artifact/browser qualification
uses separate explicit commands, with unavailable checks open rather than silently
skipped. No dependencies are expected for IPv4 math, SVG or downloads.

## Scope

### Modify or add

- `src/lib/subnet.js`: strict parsing/canonicalization and shared arithmetic,
  preserving its CIDR Expander contract except for correcting malformed input and
  host-bit enumeration defects with regression evidence.
- `src/lib/subnetProfiles.js`, `src/lib/subnetPlan.js`,
  `src/lib/subnetExports.js`: pure rules, bounded plan operations/validation and
  serialization. New module names are fixed here so ownership is reviewable.
- `src/tools/SubnetCalculator.jsx`; optional tool-private
  `src/tools/subnet-planner/SubnetMap.jsx` and `src/tools/subnet-planner/README.md`.
- `tests/lib/subnet.test.js`, `tests/lib/subnetProfiles.test.js`,
  `tests/lib/subnetPlan.test.js`, `tests/lib/subnetExports.test.js`,
  `tests/tools/SubnetCalculator.test.jsx`, `tests/tools/CidrExpander.test.jsx`.
- `tests/editions/subnetPlanner.test.js`: planner-specific use of 1.4's edition
  qualification harness, without changing the admission policy.
- `src/lib/toolRegistry.js`: integrator-owned update to this existing tool's
  description/capability text only; no new ID, path, category or entry.
- `docs/apps/tool-reference.md`, `docs/architecture.md`, `src/lib/README.md`,
  `src/tools/README.md`, `tests/editions/README.md`: only planner behavior and file
  inventory. This spec, its worklog and
  `docs/specs/reviews/review-m1-3-cloud-subnet-planner.md` for execution/decisions.

### Do not touch

- `.github/workflows/`, package dependencies/lockfile, Docker, deployment settings
  or release publication. Spec 1.6's approval does not transfer to this spec.
- 1.1 shell/theme/settings/category implementations or Sentinel source.
- 1.4 DNS adapter/UI, admission semantics, edition build entry generation,
  manifests, `src/App.jsx`, `scripts/prerender.mjs`, `scripts/generate-meta.mjs`.
  Request a bounded integrator amendment if a genuine integration defect requires
  one of these files; do not fork edition logic into the planner.
- `src/tools/CidrExpander.jsx` and unrelated tool logic. Correct shared behavior
  through the pure module and explicit regression tests.
- Persisted tool inputs, external services, infrastructure-as-code or PNG export,
  a chart engine, address-by-address enumeration or new dependencies.

## Plan and interaction contract

IPv4 octets and prefixes accept complete decimal values only; reject signs,
fractional/exponent forms, partial numbers, missing fields and out-of-range values.
Define surrounding-whitespace handling explicitly in tests. Canonicalize host bits
before storage, split or export and display when normalization occurred. Preserve
unsigned arithmetic across `0.0.0.0` through `255.255.255.255`; /0 totals must not
wrap at 32 bits. CIDR Expander starts enumeration at the canonical network.

Keep a labelled table plus a proportional address-space SVG map. Selection is
keyboard accessible and shared between table/map; tiny subnets remain reachable
through the table without inflating their map area. Use semantic tokens and
labels/patterns so color is never the only signal. Remove the existing raw color
palette within the planner while preserving meaningful differentiation. Parent
containers do not reserve addresses; totals sum leaf reservations only.

A binary tree has at most 1,024 leaves (2,047 total nodes, depth at most 32).
Reject an over-limit split without mutation. Do not permit a split that would
produce profile-invalid children. A profile change revalidates the complete tree,
preserves inputs/notes and marks invalid leaves. It may leave an invalid plan for
repair; disable CSV/SVG/print that would represent it as valid. Explicit JSON Save
remains available to preserve that work and identifies it as needing validation.
Joining discards descendant notes only after confirmation; cancelling changes
nothing. Provide one-step undo for the last split/join/profile change, restoring
notes and profile together. Explicit load/reset establishes a new undo baseline.

JSON schema v1 records schema version, root, profile, rule revision, hierarchy and
notes; derived counts are recomputed, never trusted. State identity comes from
canonical network/prefix, not user-supplied duplicate IDs. Validate schema/type,
known profile, prefix depth, child pairing, no duplicate/overlapping/out-of-parent
leaves and limits before replacing state. Read at most 2 MiB; reject a larger file
before reading its contents. Unknown schema/profile/revision is a visible import
error leaving state intact. A known revision is recalculated against the bundled
rules; profile-invalid but structurally valid plans load with visible invalid
markers, matching profile-switch behavior. Import never executes markup. No
input persistence without explicit Save; no localStorage/history of plans.

## Gates and acceptance

### Gate 1.3.1 — Math, rules and plan model

Commit data/rules before presentation. Record official-source evidence and the
rule revision. Write regression fixtures before correcting the current permissive
`parseInt` parsing and host-bit storage/enumeration behavior. Implement pure rule
validation and immutable bounded plan operations.

- Reject `10x.0.0.1/24`, empty octets, `10.0.0.1/24x`, negative and >32 prefixes;
  canonicalize `192.168.1.129/25` to `192.168.1.128/25`.
- Cover /0, /31, /32, `255.255.255.255/32`, a /0 split, and CIDR Expander's existing
  1,024-address enumeration threshold without allocating /0 addresses.
- Verify each provider's size boundary and adjacent rejection, private containment
  and reservation counts. Include a larger container with valid leaves and prove
  container reservations are not counted twice.
- Test split/join invariants, exact 1,024-leaf acceptance and 1,025-leaf refusal,
  profile change preserving notes, and one-step undo restoring the previous tree.
- Run focused pure-module and CIDR Expander suites; preserve failing-before/fixed-
  after evidence for parsing/canonicalization, not just new happy-path tests.

### Gate 1.3.2 — Workspace and accessible map

Integrate 1.1's accepted React controls and chart/frame/export patterns. An SVG
map is sufficient. Preserve the existing route and generic split/join workflow.

- Component tests exercise selection, split/join, annotated-descendant confirmation
  and cancellation, undo and invalid-profile export disabling through user actions.
- At 320 px and desktop, in every 1.1 theme, verify labelled table scrolling,
  keyboard selection, visible focus, non-color status and tiny-subnet reachability.
- A 1,024-leaf fixture stays operable; record rendering/interaction observations
  and fix hangs rather than inventing unsupported timing guarantees.

### Gate 1.3.3 — Portable imports and exports

Deliver JSON Save/Load, CSV leaf table, self-contained SVG map and print view.
Visual output includes profile, rule revision/date and legend. CSV quotes delimiters,
quotes/newlines and neutralizes spreadsheet formula prefixes in user labels/notes,
including after leading whitespace/control characters. SVG XML-escapes user text,
contains needed styles and references no external resource. Print includes the
readable leaf table; do not truncate the plan to the screen viewport.

- JSON round trip preserves hierarchy/notes/profile and recomputes forged counts.
- Malformed, oversized, excessive-depth, duplicate, overlapping, out-of-parent and
  unknown-version imports leave plan, selection and undo state unchanged.
- A structurally valid profile-invalid saved plan reloads marked invalid; it cannot
  silently become a certified export. Plain JSON saving still preserves its notes.
- Test hostile notes (`=`, `+`, `-`, `@`, leading whitespace, quotes/newlines,
  `<script>`, `&`) in CSV and SVG. Open the SVG outside the app and inspect an actual
  print preview; snapshots alone do not establish portability/readability.

### Gate 1.3.4 — Integrated planner qualification

Run full tests and both edition builds from a clean checkout of the integrated
1.1/1.4/1.3 candidate. Check generic CIDR Expander and planner regressions together.
Record browser results at 320/768/1440 px, all themes, 200% zoom and keyboard-only
use. Exercise normalization, split/join/undo, notes, rule/profile changes, all
exports and malformed import preservation. Keep the plan's 1,024-leaf limit and
2 MiB import limit visible in the test evidence. An unavailable check stays open.

### Gate 1.3.5 — Edition qualification

Use 1.4's same built-artifact checks and request interception, not a second policy.
The existing planner route/chunks remain present in both full and airgap builds;
registry tool counts do not increase just because it gained cloud profiles.
Generated counts, categories and discovery lists match each edition registry.
In a fresh browser context permitting only the local server, exercise the planner's
imports, exports, map and all provider profiles and inspect outgoing attempts.
There must be no rule fetch, cloud API request or dependency on connected DNS.
Rerun 1.4's artifact exclusion checks after integration to prove planner changes
have not pulled connected code into airgap. Repackage/re-hash the final candidate;
evidence for the earlier 1.4 artifact alone does not qualify the final package.

### Gate 1.3.6 — Closeout

Seal the worklog with gate commits, exact qualified source SHA, rule-source
verification, command results, test counts, browser/export evidence and final
artifact hashes/paths. Reconcile the allowed diff and record deferred issues.
Prepare a draft PR body with `Closes #N` and dependency/integration references.
Push, PR publication, ready/merge and artifact publication follow the operator's
explicit authority; local preparation does not grant it. A review entry for any
unresolved decision includes evidence, impact and a concrete yes/no question.

## Stop conditions

Stop the affected gate and record evidence if official provider rules contradict
this bounded model, source verification is unavailable, shared-module fixes break
CIDR Expander outside the stated corrections, required 1.1/1.4 integration is
missing, or implementation requires another file/dependency/service outside scope.
Continue independent pure work where useful; do not certify UI/edition gates early.
Network attempts in local planner operation, note loss, non-atomic import or
unexplained failing tests block qualification. Report the defect to its owner;
do not weaken tests or enlarge scope silently. The executor may choose internal
algorithms and accessible SVG layout within these contracts, not new product scope.
