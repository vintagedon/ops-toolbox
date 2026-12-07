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

## Gate 1.3.3-prep — Pure imports and exports

Gate 1.3.1 local commit: `f73a323d133af4a710cbf149142a73f504f7fbf6`.

Prepared schema-v1 JSON Save/Load, CSV leaf serialization and a self-contained SVG
with a proportional map, numbered complete leaf ledger, wrapped notes, legend and
profile/rule date metadata. JSON rejects unknown schema/profile/revision and
structural violations atomically; load clears undo and establishes root selection.
Derived counts and supplied IDs are discarded. Structurally valid profile-invalid
plans remain saveable and load invalid; CSV/SVG refuse them.

The pure `assertImportSize(file.size)` guard is mandatory **before** future UI file
reading; parsing also independently checks the 2 MiB UTF-8 limit. This preparation
does not implement file reading, downloads, print or UI handlers. CSV neutralizes
formula prefixes behind Unicode whitespace/control/format characters; SVG escapes
markup, replaces XML-invalid characters, includes local styles and preserves tiny
proportional widths without a minimum-area distortion.

Additional regressions found and fixed two boundary defects while building imports:
array-valued profiles were coerced to object keys; imported host bits were normalized
without the normalization flag. The final model rejects nonstring profiles and
exposes normalization when any imported node changes. Their failing evidence is
retained in `/tmp/ops-planner-profile-type-red.log` (1 failed/29 passed) and
`/tmp/ops-planner-import-normalization-red.log` (1 failed/29 passed).

Final frozen implementation validation (Node v22.23.5 / npm 12.0.2):

- `npm run test -- tests/lib/subnet.test.js tests/lib/subnetProfiles.test.js tests/lib/subnetPlan.test.js tests/lib/subnetExports.test.js tests/tools/CidrExpander.test.jsx` — **108 passed**, five files. `/tmp/ops-planner-final-focused.log`.
- `npm run test` — **736 passed**, 70 files. `/tmp/ops-planner-final-full.log`. This is the run after all source fixes; the earlier full run had the same counts but preceded import-normalization visibility.
- `npm run build` — **passed**, 27 prerendered route pages and 27 sitemap entries. `/tmp/ops-planner-final-build.log`. Existing large-chunk warning remains; no build setting or dependency changes were made. This is the ordinary current application build, not full/airgap qualification.
- `git diff --check` — passed.
- Initial export suite ran before its production module existed (`/tmp/ops-planner-exports-red.log`); first implementation passed 28 cases (`/tmp/ops-planner-exports-green.log`). Final focused tests contain the strengthened 30 export/import cases.

The implementation is frozen for independent review. This checkpoint is **partial
1.3.3 preparation**, not gate completion. Gate 1.3.2 UI/accessible map, remaining
1.3.3 Save/Load/download/print UI and rendered SVG/print inspection, integrated
1.3.4/1.3.5 edition/browser checks and 1.3.6 closeout remain pending their upstream
prerequisites. No browser/print portability or release readiness is claimed.

## Independent review disposition — 1.3.3-prep size-bound repair

The independent reviewer checked frozen `e2ebc47006cb96ae8922ca6ea3fdc0dfc6454270`,
independently passed its 108 focused tests, and identified one P2 finding: pretty
JSON formatting could expand a valid exact-2-MiB import beyond the reload limit;
unrestricted local notes could also produce an unloadable Save. No other finding
was reported in that review.

Reproduced the defect with five failing regressions before changing production
code: exact-byte ASCII and multibyte round trips, canonical metadata expansion,
and oversized ASCII/multibyte local notes. `/tmp/ops-planner-size-red.log` records
**5 failed, 30 passed** in the export suite.

Save now uses compact JSON and checks the same 2 MiB UTF-8 byte budget as Load.
Every successful Save is reloadable within that budget. Oversized Save throws a
clear error instructing the user to shorten notes; it neither mutates nor truncates
the existing plan. Note edits themselves remain unrestricted, and the future UI
must surface this Save error instead of downloading an unloadable document.
Import checks canonical Save size before replacing state: metadata/number spelling
may add bytes to an otherwise bounded raw document, and an oversized canonical
result is rejected atomically with an explicit 2 MiB budget error. Exact-limit
canonical documents round trip with ASCII or multibyte notes. This boundary and
the future UI obligation are documented in `src/lib/README.md`.

Validation after repair (same Node v22.23.5 / npm 12.0.2):

- Five-file focused command recorded above: **113 passed**, `/tmp/ops-planner-size-focused.log`.
- `npm run test`: **741 passed**, 70 files, `/tmp/ops-planner-size-full.log`.
- `npm run build`: **passed**, 27 prerendered routes and sitemap entries; existing large-chunk warning only, `/tmp/ops-planner-size-build.log`.
- `git diff --check`: passed.

Frozen again for independent re-review. This local corrective checkpoint remains
1.3.3-prep; all UI/browser/print/upstream/edition prerequisites listed above remain
pending and no publication is authorized or performed.

## Review closeout — partial local preparation complete

Final independent review **APPROVED** implementation commit
`3f1073148da2674dc19e77fa76b0bf7ef9ebad68`. The original P2 JSON round-trip finding
is resolved; the reviewer reported no remaining actionable findings. Independent
verification covered exact-2-MiB ASCII/multibyte round trips, over-limit rejection,
atomic rejection of canonical metadata/numeric spelling growth, preservation of
notes and undo after failed Save, and all **113 focused tests passing**.

Status: **Partial local preparation complete and independently reviewed**. Local
checkpoints are `f73a323` (1.3.1), `e2ebc47` (1.3.3-prep), and `3f10731`
(1.3.3-prep reviewed size-bound repair). This final closeout changes documentation
only; the exact reviewed implementation remains `3f1073148da2674dc19e77fa76b0bf7ef9ebad68`.
The recorded 741-test full suite and successful build remain the implementation's
validation evidence; documentation-only closeout does not require repeating them.

This is not full feature completion or release acceptance. Qualified 1.1/1.4
integration SHAs and merged Sentinel pin remain pending. UI, accessible map,
Save/Load/download controls, print and standalone SVG visual inspection, integrated
browser/edition qualification, and final spec closeout remain open. All work is
local; no push, PR, merge or artifact publication was performed in this lane.

## December 6 — UI integration authorized

Don approved proceeding to 1.3 after PR #32 merged and production and ML01a
were verified. The 1.1 baseline is `d55d422dddaac108e0b599097c9b03f6ba9c63bb`,
the approved workspace refinement is `7e7b134e79f7c3dd813564b7ff146b2e70061a4f`,
and the merged Sentinel pin is `f6fb656ca8cffb398063f757b658712763b9aa08`.
The qualified 1.4 dependency is `8fe2542e662c43a0d011f392248430e2d0cc33fa`
(PR #32), verified on both production hosts and ML01a under run 47661717322.

Integrating that dependency into the existing local branch preserved both the
workspace invalid-input test and the planner's strict parsing/canonicalization
regressions in CIDR Expander. Node v22.23.5 and npm 12.0.2, fresh `npm ci`,
and 120 passing focused tests establish the integrated baseline. No 1.3 push
or release. Gate 1.3.2 is next.

## Gate 1.3.2-prep — Local workspace checkpoint

The existing route now uses the accepted workspace panels for network input,
capacity, a proportional SVG map and the leaf table. Generic and three cloud
profiles show distinct assignable and reserved capacity without any provider
request. Table and keyboard map selection are synchronized. Subnet notes
survive profile switches and are restored by undo after an annotated join.
A canceled join has no effect. Invalid leaves show the reason in text.

- Initial workspace suite: 10 failed on the pre-implementation component.
- Workspace and CIDR Expander after implementation: 16 passed.
- Full integrated suite: 1,151 passed across 84 files. Local full-edition
  build passed and the planner route was available for browser checks.
- Chromium passed Light, Ember and Sea at 320, 768 and 1440 CSS pixels
  (nine combinations). Verified visible keyboard focus, scrollable table,
  synchronized selection, proportional splits, AWS capacity, no page errors
  and no out-of-origin requests. Visual checks included Sea at 320 and
  1440. The browser plugin is unavailable, so this used local Playwright.

This is a local checkpoint, not 1.3.2 acceptance or edition qualification.
The user has not authorized 1.3 publication. The integrated 1,024-leaf UI
fixture, export gating for invalid plans, JSON/CSV/SVG/print controls,
200% zoom, and the final fresh edition runs remain open. The reviewed pure
JSON and export paths stay available for 1.3.3, with no persistence or new
dependencies.

## Gate 1.3.3-prep — Portability wiring candidate

Don authorized finishing 1.3 locally and asked to see the finished planner
before shipping. Wired JSON Load/Save, CSV/SVG downloads, and the browser's
print preview to the accepted workspace. A stale file read cannot replace
newer work. Failed imports preserve the current plan and undo. Invalid plans
can still be saved as JSON but cannot be exported as validated visuals.
The print ledger reuses the existing table in unscrolled, paginated form.

Integrator amendment: one tool-private CSS file owns print-only presentation.
The opt-in 1.4 artifact runner calls the new planner scenarios through its
existing byte checks and request interception. Vitest excludes the scenario
module from default discovery. No edition policy, application route, CI,
dependencies, deployment, or unrelated tool changed.
Focus suites: 8 UI tests red before wiring, then 53 portability and pure
serialization tests pass. Gates remain open pending clean built-artifact,
actual print preview, and standalone SVG qualification.

Independent review of `2e4bf1e` found three issues. Reproduced and fixed:
split must respect root-wide private scope, malformed UTF-8 must not silently
replace the current plan, and wide characters must wrap in standalone SVG.
Also preserved the original usable-IP detail for the selected leaf as its
profile-specific assignable range. Focused regressions were added before fixes.

Follow-up review confirmed the state fixes and found that two-/three-em
punctuation could still exceed heuristic wrapping in SVG. The serializer
now fits note lines using local browser font measurements when available
and emits explicit text lengths for standalone viewers. The new pure test
failed before the fix; 57 focused tests pass. The artifact runner checks
the actual SVG text bounds in a separate document with wide glyphs.

## Gate 1.3.2 — Workspace accepted for local review

Full and airgap each passed keyboard selection and visible focus in Light,
Ember and Sea at 320, 768 and 1440 CSS pixels. The narrow table scrolls by
keyboard and can select the /32 in a /0 plan without exaggerating its area on
the map. Both loaded and edited the last leaf of a 1,024-leaf plan while
refusing the 1,025th. Invalid-profile output controls were disabled.

## Gate 1.3.3 — Plan portability verified

Both built editions round-tripped JSON bytes and preserved state on malformed,
unknown, oversized or invalid UTF-8 input. Structurally sound but profile-invalid
plans load marked invalid, remain savable as JSON, and cannot be presented as
valid CSV/SVG/print. Both standalone SVG files opened directly in Chromium
with escaped notes, no external requests and wide-glyph bounds of x=959
inside the 1,000-unit viewBox. Native print preview was inspected. Each large
print ledger contained all 1,024 leaves across 31 pages, repeated headings and
the last leaf's note. The sample print includes rule metadata and the map
without workspace chrome.

## Gate 1.3.4 — Integrated qualification

Frozen application source: `0502577969a5271486e9f79235c2ac377dcf94e3`.
From a clean checkout and the committed lockfile, Node 22.23.5 and npm 12.0.2
ran `npm ci`, `npm test` (1,165 tests in 84 files), `npm run build:full`,
and `npm run build:airgap`. Chromium passed native 200% zoom and keyboard
map selection in both editions, and the viewport/theme matrix showed no
page errors or unexpected requests. Both the planner and CIDR Expander
regressions are in the default suite. The independent reviewer confirmed
all findings fixed and cleared the exact candidate.

## Gate 1.3.5 — Both edition archives verified

The 1.4 harness passed 143 cases against the unpacked nginx-served archives.
That includes the original route/renderer/identity/admission checks plus 22
planner cases. Planner interactions made no off-origin requests. Full retains
26 tools and airgap retains 25, without connected DNS code in airgap.
`verify-editions.mjs`, `npm run package:edition` and `sha256sum -c` passed.

- Full archive SHA-256 `2d0dcdc1c1c5a874725ad4a5a8ae29314419825b7cadcae2bd1fa28118ecf89b`.
- Airgap archive SHA-256 `0a6ba10c2e423bd399fe9b669e216ee04536bb6e3731b2b41017636e9628c9f3`.
- Exact receipts, browser logs, archives and print proof:
  `/opt/agents/repos/work-logs/evidence/2026-12-06-opstoolbox-publication/planner-1-3-qualified/`.

## Gate 1.3.6 — Local closeout

Qualification is sealed. Only allowed planner and bounded test-harness files
changed relative to the edition baseline. This closeout changes docs only.
See the [review and proposed PR body](../docs/specs/reviews/review-m1-3-cloud-subnet-planner.md).
The finished planner is awaiting Don's visual and publication review. No
push, PR, external upload or deployment has been performed.

### Gate 1.3.6 — Published review follow-up

Don approved publication, conditional merge, production verification, and
ML01a refresh. PR #34 opened and became ready. Initial hosted CI, Codex,
and 143 preview/airgap cases passed at `9f5d6f8`. Kilo raised five points:
two were contradicted by pinned provider documentation, and three informed
a current library README, print color fallback and pending-import fix.
The two new import regressions reproduced the rejected-action race before
the fix. Fresh CI and exact-head reviews are required after the follow-up.
