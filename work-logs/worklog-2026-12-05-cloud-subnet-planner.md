---
title: "Cloud subnet planner pure preparation"
description: "Gate 1.3.1 and partial 1.3.3 preparation, pending workspace and edition integration"
date: "2026-12-05"
version: "1.0"
status: "in-progress"
tags:
  - type: worklog
  - domain: networking
---

# Cloud subnet planner preparation

## Authority and baseline

- Issue: [#27](https://github.com/vintagedon/ops-toolbox/issues/27).
- Approved spec: `docs/specs/spec-m1-3-cloud-subnet-planner.md` v0.4, SHA-256 `0de6ca13521639ba0afaa45353a7d00eeaf76fe3f04e03a06cc1c63466bc282d`.
- Release contract v0.2, SHA-256 `1f7aac4867966b1a2c72fb17766c494d9488f009c391512b022b48cd797f24a9`.
- Authority: Don's December 5, 2026 parallel pure-preparation authorization, approval record `recibdzmYPD7JKRMP`; integrator go after package PR #26 merged.
- Branch: `task/1-3-cloud-subnet-planner`.
- Startup/base: `6edf9735de248606fe09b26c08db220af8228c65` (merged package PR #26). Clean before work.
- 1.1 qualified integration SHA: **pending**. Merged Sentinel pin: **pending**. 1.4 qualified integration SHA: **pending**.
- These pending prerequisites permit pure preparation only; gates 1.3.2 and 1.3.4–1.3.6 remain open. No UI, registry, route, theme, edition, workflow, dependency or lockfile change is authorized here.
- Actual toolchain: Node `v22.23.5`, npm `12.0.2`, via `PATH=/home/crainbramp/.npm/_npx/473ac71a44ac062e/node_modules/.bin:$PATH`.
- `npm ci` succeeded from the committed lockfile (375 packages); it reported two existing dependency advisories (one low, one high). Dependency remediation remains outside this lane.
- All gate commits remain local; no push, PR, merge or release publication.

## Gate 1.3.1 — Math, rules and immutable plan

Bundled rule revision: `2026-12-05.1`. Official sources were retrieved and checked on December 5, 2026 (America/New_York client date):

| Source | Verified standard IPv4 behavior |
|---|---|
| [AWS subnet sizing](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html) | /16–/28; first four and last address reserved |
| [Azure virtual network FAQ](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq) | /2–/29; first four and last address reserved |
| [GCP subnets](https://docs.cloud.google.com/vpc/docs/subnets) | /4–/29; primary range reserves first two and last two |

The cloud planner intentionally supports only ranges within one RFC1918 block. Provider size limits are tested independently from that scope. Larger parent containers do not reserve addresses; only leaves contribute capacity. Invalid plans expose null capacity totals and leaf errors rather than a deployment claim.

Shared math rejects partial/sign/fraction/exponent input, trims only outer CIDR whitespace, accepts leading-zero complete decimal values, and canonicalizes host bits before storage/enumeration. Generic /0 totals remain numeric 4,294,967,296 without allocating addresses. Legacy CIDR Expander enumeration threshold remains 1,024 addresses.

Plan actions preserve identity from canonical network/prefix, input/notes across profile switches, exact state on rejection/cancellation, descendant-note confirmation, and one undo snapshot for split/join/profile changes. Reset starts a new baseline. Structural validation bounds depth 32, leaves 1,024 and nodes 2,047; exact ordered child pairing enforces containment and excludes overlap/duplicates.

Validation evidence:

- Before math fixes: `npm run test -- tests/lib/subnet.test.js tests/tools/CidrExpander.test.jsx` — **15 failed, 35 passed**. Failures demonstrated permissive parsing, noncanonical storage/enumeration and both visible component regressions. Log: `/tmp/ops-planner-red.log`.
- After math fix: same 50 regressions passed; new profile/model tests initially failed to load their not-yet-created modules (`/tmp/ops-planner-model-red.log`).
- Focused math/profile/model/Expander: **78 passed**, four files (`/tmp/ops-planner-gate1.log`).
- First full run exposed a timeout in the test that built 1,024 leaves through 1,023 actions. Replaced repetitive setup with a self-contained binary-tree fixture; the test still executes the real 1,023→1,024 acceptance and 1,024→1,025 refusal. No limit/timing guarantee was relaxed.
- `npm run test` — **706 passed**, 69 files (`/tmp/ops-planner-gate1-full.log`), no prior dist/browser prerequisite.

Gate 1.3.1 is locally implemented and tested, pending independent review. UI and edition acceptance are not claimed.
