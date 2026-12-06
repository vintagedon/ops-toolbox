---
title: "Release editions: sealed local delivery"
description: "Qualified full/airgap candidates and DNS; publication pending"
date: "2026-12-05"
version: "1.0"
status: "Sealed local delivery; publication pending"
tags:
  - type: worklog
  - domain: networking
---

# Release editions: sealed local delivery

## Current delivery

All six local gates are complete. The qualified application source is
`fc110ff9ce42908c6a59ff1c83b79e05e2298b1c`; later closeout commits change only
Markdown documentation. Publication, hosted review/CI and production 1.4 remain
pending. The sections below are chronological: early pending dependencies and
failed probes describe their historical checkpoints, not current blockers.
The final seal commit is the commit containing gate 1.4.6 below; its exact SHA is
recorded in the durable `closeout.json` alongside the source-qualified receipt.

## Dispatch and authority (historical startup)

- Issue: [#28](https://github.com/vintagedon/ops-toolbox/issues/28).
- Approved specification: `docs/specs/spec-m1-4-release-editions.md` v0.5,
  SHA-256 `60e1d170a87614073caf1ace94eca199b97bd3da0a2a0359772f56cdedf02c3d`.
- Contract: `docs/specs/release-package-contract.md` v0.2,
  SHA-256 `1f7aac4867966b1a2c72fb17766c494d9488f009c391512b022b48cd797f24a9`.
- Startup/package merge: `6edf9735de248606fe09b26c08db220af8228c65` (PR #26).
- Branch: `task/1-4-release-editions`; worktree: `ops-editions-prep/ops-toolbox`.
- Authority: Don's December 5, 2026 approval `recibdzmYPD7JKRMP`, followed by
  integration-owner go after PR #26 merged. Isolated DNS exception to historical
  local-only instructions applies only to this approved adapter. No other API,
  publishing, push, PR, merge or UI/build/registry authority is exercised here.
- Node `v22.23.5`, npm `12.0.2` via
  `PATH=/home/crainbramp/.npm/_npx/473ac71a44ac062e/node_modules/.bin:$PATH`.
- `npm ci` succeeded using the committed lockfile; SHA-256
  `acf3b68010c5c8d51811e2bb15c033e035d59c8c496d8e70f6d4689266719fc4`.
  npm reported two existing audit findings (one low, one high); dependency
  remediation is outside this preparation's scope.
- Integrated 1.1 SHA: **pending**. Merged Sentinel pin: **pending**.
  Neither is waived; both precede UI integration and final qualification.

## 1.4.1-prep — Provider and domain rules (partial)

Verified December 5, 2026 America/New_York (browser receipt UTC December 6).
Provider: Cloudflare public resolver, `https://cloudflare-dns.com/dns-query`.
Official sources reviewed:

- [API](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/):
  documented endpoint, no authentication, JSON GET support.
- [JSON format](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/):
  `Accept: application/dns-json`, `name` and `type`, response fields; schema is not
  an RFC and may change. Parser must fail clearly on malformed responses.
- [Resolver terms](https://developers.cloudflare.com/1.1.1.1/terms-of-use/) and
  [Website/Online Services terms](https://www.cloudflare.com/website-terms/)
  (effective August 1, 2025): public resolver is covered without account or
  subscription; disruption, overburdening and bypassing limits are prohibited.
  Service may change or stop. No conflicting condition was identified for a
  single explicit lookup; this is not a provider availability guarantee.
- [Resolver privacy](https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/):
  limited query/debug logs and truncated IPs may be retained for up to 25 hours;
  sampled troubleshooting packets and retained aggregates are documented.
  Future UI must disclose the provider; it must not promise the provider retains
  nothing. The application itself adds no query logs, history or storage.

No explicit CORS promise was found in current official API documentation. Actual
browser observation supplies the CORS evidence instead:

```json
{"verifiedAt":"2026-12-06T01:53:49.703Z","origin":"http://127.0.0.1:38227","browser":"Chromium 156.0.8078.4","url":"https://cloudflare-dns.com/dns-query?name=example.com&type=A","method":"GET","accept":"application/dns-json","credentials":"omit","referrerPolicy":"no-referrer","redirect":"error","cache":"no-store","httpStatus":200,"responseType":"cors","contentType":"application/dns-json","access-control-allow-origin":"*","dnsStatus":0,"answerCount":2}
```

Receipt command: `PLAYWRIGHT_BROWSERS_PATH=/opt/agents/data-storage-write/playwright-browsers node /tmp/ops-dns-cors.mjs`.
The temporary harness used the existing Playwright module at
`/opt/agents/venv/lib/python3.14/site-packages/playwright/driver/package/index.mjs`,
served a minimal page on a real loopback HTTP server, and evaluated native fetch
in a fresh Chromium context. Response headers came from Playwright's response
observer; JSON was read by page JavaScript with normal CORS enforcement. No proxy,
CORS override or disabled browser security was used. The lookup was `example.com`
only. Unit tests never depend on this external response.

Input contract: ASCII hostname labels, including already encoded `xn--` labels;
no Unicode-to-IDNA conversion. Trim surrounding whitespace, lowercase, strip one
optional final root dot. Each label is 1–63 ASCII letters/digits/hyphens with no
leading/trailing hyphen; total normalized length at most 253. Require at least
one ASCII letter (reject numeric-only names/IP literals). Single-label names are
accepted. Reject URLs, credentials, ports, paths, queries, fragments, wildcard and
underscore labels. Six record types only: A, AAAA, CNAME, MX, NS, TXT; case is
normalized. Future UI must explain the ASCII-only scope.

Adapter contract: fixed provider; only normalized name/type query parameters;
10,000 ms timeout covering fetch and response-body parsing; no credentials,
referrer, cache persistence, redirects, automatic retries or query history.
Cancellation/disposal and request sequencing suppress stale results.

Validation: `npm test -- tests/lib/dnsLookup.test.js` initially failed 11 positive
normalization cases with the missing implementation, then passed 41 tests after
implementation. No edition admission/helper fixtures are claimed. **Gate 1.4.1
is not complete.** Edition data and shared-helper integration await 1.1.

## 1.4.2-prep — Pure parser, adapter and request lifecycle (partial)

Provider/domain checkpoint commit: `e20cba3` (`1.4.1-prep`). This second local
checkpoint adds response normalization, a fixed-endpoint native fetch adapter,
a framework-independent request controller and pure CSV serialization. The
controller returns `null` for superseded/disposed calls; the future UI must ignore
those values and dispose its controller at unmount. Only explicit `lookup` calls
perform network requests. Cancellation and the ten-second timer settle promptly
even with a stalled transport/body reader. No automatic retries are introduced.

The parser checks DNS response codes, echoed query, answer shape/type/TTL and
optional boolean flags. It distinguishes NXDOMAIN, resolver errors and successful
empty answers. Answer data remains text, including hostile TXT strings; the CSV
serializer quotes cells and neutralizes formula/control prefixes. The README
states the pending UI responsibilities for inert rendering and selected-result
copy/export. These pure checks do not prove the future DOM or download wiring.

Validation using the recorded Node/npm PATH:

- `npm test -- tests/lib/dnsLookup.test.js tests/lib/dnsClient.test.js`: initial
  parser/adapter run failed 61 cases for the missing implementation; final run
  passed **106 tests in 2 files**. External fetch is mocked; no browser or `dist/`
  prerequisite. Includes all types and exact outgoing parameters, local rejection,
  HTTP/network/invalid JSON/malformed packet, fetch/body timeout, cancellation,
  disposal, old success/failure after new success, and CSV hostile text.
- `npm test`: **764 tests in 69 files passed**, exit 0.
- `npm run build`: exit 0; existing production build wrote 27 route HTML files,
  sitemap and llms metadata. Existing large-chunk warning remains. This checks
  baseline compatibility only: DNS is deliberately not in the application import
  graph, and no edition build or exclusion claim follows from this build.
- `git diff --check`: passed. Lockfile SHA-256 unchanged from dispatch.
- Actual browser CORS/provider request: separate receipt above; not part of tests.

Changed scope across both checkpoints: `src/lib/dnsLookup.js`,
`src/lib/dnsClient.js`, their two `tests/lib/` files, `src/lib/README.md`, and this
worklog only. Dependencies, workflows, App, registry, shell, themes, edition helpers
and build scripts are unchanged. Code is frozen for integration-owner independent
review; no push, PR or merge is performed. **Gate 1.4.2 is not complete.**

## Remaining gates

Both checkpoints are partial preparation, not completed gates. UI, registry, edition admission, packaging,
actual full/airgap artifacts, browser UI behavior, CSV/download interaction,
accessibility and offline qualification all remain pending. No release is prepared
or published by these pure-module checkpoints.

## Independent review disposition — 1.4.2-prep

Independent review of `de52d35` identified a real ASCII-validation bypass:
Unicode Kelvin sign U+212A lowercases to `k`, so `K.example` was accepted before
its original characters were checked. The analogous type input `Nſ` (U+017F,
long s) uppercases to `NS`. Both now return `invalid-input` before case conversion
and make zero fetch calls. Validation runs on the trimmed raw domain and record
type; surrounding Unicode whitespace still trims as previously documented.

Regression evidence (same recorded Node/npm toolchain):

- `npm test -- tests/lib/dnsLookup.test.js tests/lib/dnsClient.test.js` before fix:
  four new regressions failed, 107 tests passed; whitespace behavior already passed.
  Receipt: `/tmp/ops-dns-ascii-red.log`.
- Same focused command after fix: **111 tests in 2 files passed**, exit 0.
  Receipt: `/tmp/ops-dns-ascii-green.log`.
- `npm test`: **769 tests in 69 files passed**, exit 0.
  Receipt: `/tmp/ops-dns-ascii-full-tests.log`.
- `npm run build`: passed, exit 0; 27 route HTML files and metadata, with the
  previously noted large-chunk warning. Receipt: `/tmp/ops-dns-ascii-build.log`.
- `git diff --check`: passed. Fix scope is the normalizer, its tests, adapter
  regressions and this disposition only. No gate completion or integration status
  changes; code is frozen again for exact-head re-review.

The integration owner will retain the scratch receipts with central evidence.


## Local preparation review closeout — 1.4.2-prep

Reviewed implementation SHA: `469167e5d1628245d3831f5d27bb05063ac50cf7`.
The independent reviewer approved the bounded DNS preparation with **no remaining
findings**, reproduced the Unicode-domain and record-type rejection cases with
zero fetch calls, and independently passed **111 targeted tests**. The integration
owner relayed this exact-head verdict and authorized this documentation-only
closeout. No source or tests changed after that review; the previous full-suite
and production-build receipts remain applicable.

Local partial preparation is complete and reviewed. Preparation checkpoints are
`e20cba3` (provider/domain rules, 1.4.1-prep), `de52d35` (parser/adapter,
1.4.2-prep), and `469167e` (review fix, 1.4.2-prep), followed by this worklog-only
closeout. These commits remain local. **Neither gate 1.4.1 nor gate 1.4.2 nor
spec 1.4 is complete.** The pending 1.1 integration SHA, Sentinel pin, UI,
edition admission/builds, packaging and runtime qualification listed above remain
mandatory. The integration owner retains the central evidence and queue records.

## Integration dispatch — December 5, 2026

Don approved publishing/merging1.1 when clean, production verification, then1.4.
PR30 merged as `d55d422dddaac108e0b599097c9b03f6ba9c63bb` after722tests/build,
Docker and clean Codex/Kilo reviews. Production run47608962718 verified189files
onbothhosts; live31pages and25toolactions pass. Existing public analytics injection
and Mermaid race issue 31 are retained exceptions, not new edition capabilities.

Integrated1.1SHA: `d55d422dddaac108e0b599097c9b03f6ba9c63bb`.
Accepted Sentinel pin: `f6fb656ca8cffb398063f757b658712763b9aa08`.
Resume from reviewed prep9cf915e on the existing task/1-4-release-editions branch.
The README auto-merge preserves toolFilters and both DNS module rows. Specv0.5,
contractv0.2 and lockfile hashes remain those recorded at initial dispatch.
Node22.23.5/npm12.0.2 remain the toolchain. Fresh integrated baseline checks follow.
Native Codex executes; no additional GLM implementation instances. Local gate
commits/artifacts only: no1.4push, PRreadiness, merge, artifactpublication or new
workflow authority is inferred. The in-repo gate worklog remains the execution
ledger, preserving repository conventions rather than a second competing queue.

## Gate 1.4.1 — Provider and edition data complete

Integrated baseline: npmci,833tests/75files and build pass at ea6a455 with the
recorded Node22/npm12 toolchain and unchanged lockfile. Browser provider recheck
at2026-12-06T03:55:51Z confirms native example.com/A JSON GET returns200,CORS*,
DNSstatus0 andtwoanswers. Official JSON documentation/privacy reread; previously
recorded same-day terms review and10second/ASCII contract remain applicable.
Evidence includes /tmp/ops14-provider-recheck.json and starting-registry.json.

Data decisions: full admits all validated entries; airgap admits exactly local/true
using1.1's isLocalOnly. Validation runs before filtering, including excluded entries.
Emptycategories disappear; excluded descriptors contain only path and the neutral
edition-unavailable state, never name/provider/importmetadata. Preserve25starting
IDs/paths/categories and theirorder. Add exactlyone DNS Lookup entry, remote/false,
with explicit provider/transmission description and no endpoint/adapter import.
Fullprivacy copy will state localtools remainlocal andDNS sends the entered domain
only on Look up; airgap has no connected-tool discovery entry or implementation.
The unavailable page will explain the edition locally without provider details.

RED: missing editionManifest module prevented new tests loading. GREEN:38tests in
editionManifest/toolRegistry pass, covering sixcapabilitycombinations,invalidand
missingmetadata,neutraldescriptors,emptycategories,immutability,startinginventory
anduniqueDNSaddition. Root reviewed data/wording before generating entrypoints.
This gate completes data only; UI/build/runtime gates remain open.

## Gate 1.4.2 — DNS adapter and workspace complete

The reviewed parser/adapter now backs a lazy DNS Lookup page. The page discloses
Cloudflare and the transmitted domain/type before Look up, documents ASCII input
and the ten-second deadline, and makes no request on load, typing or export.
A fresh controller per effect setup handles StrictMode and disposes pending work.
Completed query metadata stays with its copy/export; starting a new query clears it.
TXT remains text, and CSV cells are escaped/formula-neutralized by the pure module.

Evidence: 28 UI cases pass with the real adapter and deterministic mocked fetch;
together with parser/adapter and route tests, 146 cases pass in four files. The
initial UI/route checks failed before implementation. An isolated mutation removing
the stale-null guard fails the newer-request-pending case. Real Chromium against
the integrated page sent exactly one normalized example.com/A request on Look up,
returned two answers, and reported no page errors. Provider receipt:
ops14-integration/dns-live.json; UI evidence: ops14-dns-ui/receipt.md.
Production build passes with 32 routes. No dependency/workflow changes.

Edition entry-point generation, packaging and final clean-artifact/runtime checks
remain open. The parallel script lane's files are not part of this gate commit.


## Gate 1.4.3-prep — Build and packaging checkpoint; qualification remains open

Implemented build-selected registry/lazy imports, neutral excluded routes, isolated
full/airgap outputs, selected metadata/social cards, module inventory, notices,
source/lock/toolchain manifests, non-circular checksums and verified archives.
The compatibility build preserves root dist and refuses nested edition outputs.
Docker explicitly selects its copied payload. Existing default smoke builds record
unknown/dirty source honestly; they cannot be packaged as qualified archives.
Clean distributable images require the actual source SHA and false dirty assertion.

Independent review found and repaired a provenance race: Git builds recheck SHA,
dirty state and lock hash after verification and before output replacement. The
37 build-fixture cases include injected mid-build changes and preservation of prior
outputs. All 918 tests in 79 files pass. No npm dependency or workflow changes.
The lockfile remains acf3b68010c5c8d51811e2bb15c033e035d59c8c496d8e70f6d4689266719fc4.

Preliminary full and airgap builds pass with 26/25 tools and 32/31 total routes.
Both social cards were visually inspected. Development archives were extracted,
checksummed and independently verified; planting the DNS endpoint and recomputing
valid checksums still fails exclusion verification. These archives explicitly carry
dirty=true and are not release artifacts. The default full Docker image built,
became healthy and passed the unchanged five-check 1.6 smoke harness.

A real browser lookup returned example.com A records with exactly one request after
submission and none on load/typing. With external requests blocked, DNS reports
failure while Subnet Calculator, Text Transformer and ASCII Banner still work.
DNS keyboard focus, loading/cancel/error states and completed-query copy/download
pass in Light/Ember/Sea at 320 and 1440 pixels, with no page overflow/errors.
A minimum table width keeps long answers readable within its horizontal region.
These checks used preliminary built artifacts, not final clean-source qualification.

Gate 1.4.4 is blocked by confirmed pre-existing automatic remote image requests in
Markdown Previewer and Mermaid image nodes. Both probes were intercepted/aborted.
A scratch-only CSP experiment blocks transport but still emits request-attempt
events and does not meet the literal zero-attempt gate. No policy or existing-tool
repair has been applied to this branch. Separate scratch repair proposals are being
prepared because this spec excludes other tools' business logic. All other 25 normal
tool actions pass in the scratch CSP probe; this does not waive the adversarial gaps.

Build prerequisite review also found that the existing hosted workflow does not
explicitly provision Pillow. A bounded isolated-venv/Pillow 13.0.0 proposal is tested
locally but remains unapplied pending workflow approval. The existing compose header
still calls its default image air-gapped; compose is outside this spec's file list,
so its comment correction accompanies that review rather than being applied silently.

Evidence: ops14-integration/{all-tests.log,full-build-first.log,
full-build-second.log,airgap-build-first.log,docker-default-build.log,
docker-default-smoke.log,dns-browser/results.json,packages/results.json,
airgap-resource-probe.json,mermaid-resource-probe.json,airgap-csp-probe.json}.
Scratch probes and archives are review evidence only. Final clean-checkout builds,
both build orders, archive/image runtime and offline save/load remain open.
No 1.4 push, PR, workflow edit, deployment or publication has occurred.


## Clean checkpoint verification and approved repair amendment

Checkpoint 9bbac6bec323c8cf9e15626d797eebd1b82b2694 was cloned independently for
qualification. npm ci and all 918 tests / 79 files pass. Both build orders pass;
selected stale files are removed, the other edition's manifest stays identical,
and the root compatibility build correctly refuses nested edition outputs.
Clean full/airgap archives were extracted and their complete checksums verified.
A separate clean checkout builds the root-dist compatibility output. The deployment
verifier recorded 321 files after its required GITHUB_SHA/DEPLOYMENT_RUN_ID variables
were supplied (the first local invocation correctly rejected missing identity).
Documentation now shows those variables.

Both clean images were built with explicit source identity, saved, checksummed,
removed by their task-owned tag, loaded again with the same image ID, and run with
--pull=never. Both became healthy and passed the unchanged five-check smoke suite.
Every declared route plus excluded/unknown route cases passed on both archives and
both restored images:132 browser route checks, no external requests or page errors.
All 25 meaningful local-tool actions pass from the extracted airgap archive. Full's
real DNS success, blocked-network/local-tool continuation and six theme/viewport
interaction cases also pass against the restored clean image.

These are partial pre-repair receipts, not a qualified release: the confirmed
Markdown/Mermaid resource probes still invalidate the airgap gate at 9bbac6b.
Exact manifests, archive/image checksums, image IDs and test receipts are joined in
ops14-integration/pre-repair-receipt.json. Final repair artifacts require new source
identity and fresh qualification; none of these old hashes certify repaired code.

The operator explicitly answered "Approve renderer repairs" and "Approve CI
prerequisite and comment". Spec 1.4 is amended to v0.6 for these bounded changes.
The tested Markdown repair is being integrated; an independent review also caught
SVG image fragments that request the current document, now covered by regressions.
The Mermaid broad-feature-ban prototype is rejected. Its implementation must retain
ordinary shapes, styling, frontmatter and exports while preventing automatic
resource loads before rendering; extra feature restrictions require review.

The exact isolated Python/Pillow 13.0.0 workflow prerequisite and compose comment
correction are applied. Workflow YAML, ordering and shell syntax checks pass; an
isolated local environment installed that version and generated a real social card.
No deployment behavior changed. Hosted CI proof awaits a future authorized push.
The approved repair integration may use minimal async ownership guards needed to
prevent older renders overwriting rejected input; this does not dispatch unrelated
lifecycle work or claim issue 31 closed.

## Gate 1.4.3 — Separate artifacts and approved renderer repairs

The build/package implementation checkpoint is complete with the approved v0.6
amendments. Full and airgap builds pass after renderer repair; the lockfile remains
unchanged (acf3b68010c5c8d51811e2bb15c033e035d59c8c496d8e70f6d4689266719fc4).
Default unit discovery remains self-contained: 1,020 tests in 80 files pass. The
final accessible Mermaid error announcement also passes all nine component tests.
The opt-in artifact runner checks served/local file identity, routes, meaningful
operations and resource attempts separately; final clean runtime receipts are gate4.

Markdown uses a private sanitizer and inert resource removal. Mermaid validates
actual parsed graph data before rendering, retaining ordinary styles, shapes,
frontmatter, embedded raster images, and SVG/PNG exports. The adapter deliberately
pins Mermaid 12.3.0 and fails closed if its private parser contract changes. The
complete parser/admission/render pipeline is serialized; stale results cannot
replace rejected input or enable stale exports. No global browser/sanitizer patch
or dependency change was introduced. Independent source/browser review found no
remaining findings after the parsed-data repair. Four export combinations (both
layouts and both internal themes) preserve styled diagrams and valid SVG/PNG.

One implementation worker stopped on an automated content block. Its stopped turn
is not a passing check; the root completed normal build/browser verification and
an independent reviewer checked the final parser-based implementation. Saved
receipts include repair-final-tests.log, repair-full-build.log,
repair-airgap-build.log, mermaid-alert-tests.log and repair-exports/ under
ops14-integration, plus ops14-review-resource-policy's final review receipts.
The approved workflow prerequisite is implemented and locally tested; hosted CI
and public release remain pending authorization. Gate4 will freeze this source
commit and qualify its archives and saved/restored images independently of the
pre-repair 9bbac6b evidence. No1.4 push or publication has occurred.

## Gate 1.4.4 — Clean runtime and installation qualification

Qualified source: fc110ff9ce42908c6a59ff1c83b79e05e2298b1c. Independent clean
clones pass npm ci, all 1,020 tests /80 files, full→airgap and airgap→full builds,
selected stale-file cleanup, other-edition preservation and nested-output refusal.
The separate compatibility clone builds root dist and passes deployment-manifest
creation with explicit GITHUB_SHA/DEPLOYMENT_RUN_ID. Both social cards were visually
inspected against manifests: full26/local25/categories4; airgap25/local25/categories4.

Clean archives were checksummed, extracted and served using their SPA nginx config.
Clean full/airgap images were built with the actual SHA/false assertion, saved,
checksummed, removed by task-owned tag, restored with identical image IDs, and run
healthy with --pull=never. Each passes the unchanged five-check 1.6 smoke suite.
The newly built default/no-argument image also passes all five checks and explicitly
records unknown/dirty/unverified source. It is not a distributable candidate.

The built-artifact browser runner passes113 checks on the archive pair and113 on
the restored-image pair, checking served/file byte identity before routes/actions
and resource probes. There are zero unexpected external attempts or browser errors.
All25 local tools additionally pass meaningful actions on the airgap archive.
Three wordlists are generated/checked against their source vocabulary; bundled UI
fonts load; BOM/CRLF import/download is byte exact; all six ASCII fonts pass the
19-check smoke. Mermaid's36-case corpus and four layout/theme SVG/PNG export cases
pass, including ordinary flow/sequence/state/class/ER/pie diagrams and styling.
One scratch corpus assertion initially counted the app's initial local logo as a
diagram image; the harness now records initial app assets separately and asserts
zero image attempts during each diagram corpus. No application change was needed.

Full's explicit real Cloudflare example.com/A query succeeds; a blocked query fails
clearly and local subnet/text/banner actions still work. Six light/ember/sea cases
at320/1440 verify focus, keyboard, overflow, cancel/error and copy/download of the
completed query after the form changes. All requested qualifications are available.
The final receipt explicitly checks shared clean source and lockfile across all
four artifacts; the browser runner itself does not impose cross-artifact identity.

Evidence: /opt/agents/scratch/tmp/ops14-final/receipt.json and its named receipts,
logs, manifests, checksums, screenshots and commands. Durable copy follows at
/opt/agents/repos/work-logs/evidence/2026-12-05-opstoolbox-release-editions/final-fc110ff/.
The independent closeout review found no implementation/scope blocker at fc110ff;
54 focused build/edition/provenance tests pass. Current documentation now reflects
qualification, while historical failed/pre-repair checkpoints remain intact.
Hosted CI, public deployment and publication are not claimed. These docs-only
closeout commits do not change the qualified artifact source SHA.

## Gate 1.4.5 — Publication review prepared

The review surface now identifies the exact qualified source, four transfer hashes,
local evidence location, verification/rollback instructions, resolved approvals and
remaining hosting/private-parser limits. Durable evidence copies were checked
against receipt artifact/report hashes;1,424files are covered by the evidence index.
Artifact names use edition+source SHA; exported image tar hashes and image IDs are
recorded separately. The proposed action is a draft PR to vintagedon/ops-toolbox,
Closes#28, hosted CI/preview and Codex/Kilo review. Ready/merge/full production deploy
requires explicit operator authority; public archive/image uploads are separate.
The earlier1.1 approval is not reused. No implementation/qualification blocker
remains locally, but no hosted1.4 result or publication is claimed.


## Gate 1.4.6 — Local closeout and planner handoff

Local gate commits:

| Gate | Commit | Outcome |
|---|---|---|
| Integrated baseline | ea6a455 | Verified 1.1 d55d422 integrated |
| 1.4.1 | cc09a63 | Validated admission and DNS provider/data |
| 1.4.2 | 67fa1f8 | Explicit DNS workspace and lifecycle |
| 1.4.3 prep | 9bbac6b | Build/package checkpoint; renderer blockers still open then |
| 1.4.3 | fc110ff | Complete build/package/approved renderer and CI repairs |
| 1.4.4 | c7a4de3 | Clean archive/image runtime qualification |
| 1.4.5 | 52647d3 | Publication review and exact artifact identities |
| 1.4.6 | This seal commit | Draft PR body and handoff; exact SHA in closeout.json |

Startup was6edf9735de248606fe09b26c08db220af8228c65; the independent DNS prep
closed at9cf915e before integrated execution. 1.1 baseline and accepted Sentinel pin
are recorded above and in the final review. Spec v0.6 contains both explicit repair
approvals. Scope review covers all53 changed files versus d55d422, including the
unchanged lockfile and narrowly approved workflow/compose changes. The final
post-fc110ff diff contains only documentation. Primary main remains clean at
`d55d422dddaac108e0b599097c9b03f6ba9c63bb`. No 1.4 push/readiness/merge occurred.

Runnable verification is preserved as `builds.sh`, `compat.sh`, `images.sh`,
`runtime.sh`, `image-runtime.sh`, `default-smoke.sh` plus browser probes in the
final evidence directory. Their absolute paths describe the execution environment;
release-portable commands are in docs/releases/editions.md and
 tests/editions/README.md. The receipt records the qualified source, all artifact
checksums and test/report paths. Public artifact uploads remain outside approval.

For 1.3, integrate after 1.4 merges. Preserve the existing subnet-calculator registry
identity and local/offline admission. Reconcile the reviewed pure planner work with
current source; let this edition layer own App selection, registry replacement,
metadata and packaging. Add substantive planner result/import/export assertions to
the browser action check when selectors change. Regenerate and qualify both editions,
archives and images with fresh source/hash receipts. Earlier 1.4 artifacts cannot
certify new planner code. No new 1.3 UI implementation is dispatched by this handoff.

### Prepared draft PR

Title: feat: add full and airgap editions with explicit DNS lookup

Closes #28

Ops Toolbox can now build separate full and airgap distributions. Full includes
DNS Lookup with an explicit provider disclosure and Look up action; airgap contains
only the 25 admitted local/offline tools and omits connected code and discovery.
The existing root-dist full build remains compatible with production deployment.

Both archives and Docker images include source/lockfile manifests, complete assets,
checksums, licenses and offline installation instructions. Approved Markdown and
Mermaid repairs prevent input-triggered resource loads while retaining ordinary
rendering, styling and exports. The only workflow change installs Pillow 13.0.0 in
an isolated environment before social-card generation.

Validation: 1,020 tests; both build orders and root-dist compatibility; 113 browser
checks on archives and 113 on restored images; all 25 local tool actions; wordlists,
fonts, file byte fidelity, Mermaid exports, real DNS and six theme/viewport cases.
Both qualified images survive save/load with identical IDs and run healthy with
--pull=never. Default-image smoke behavior also passes. Independent local reviews
are clean. Hosted CI, preview and Codex/Kilo reviews remain to run after publication.

Artifact source: fc110ff9ce42908c6a59ff1c83b79e05e2298b1c; later commits close out
only documentation. See docs/specs/reviews/review-m1-4-release-editions.md for exact
hashes and limitations. Mermaid's private parser adapter is pinned to12.3.0 and
fails closed on drift; existing public Cloudflare injection remains a hosting
exception. Public release uploads are separate from this proposed PR.

### Seal

Local execution and evidence preservation are complete. No unavailable qualification
is marked passed. The remaining operator decision is publication of the reviewed
branch and conditional merge/deployment after hosted checks and reviews are clean.


### Gate 1.4.6 reopened — publication review follow-up, December 6

Operator explicitly approved PR32 publication/readiness and conditional merge,
production verification, ML01a refresh, then 1.3. Kilo completed on c956f18 with six
findings; CI and Codex were clean, but the Kilo report held the merge. Repairs and
regression verification proceed under that approval. No merge or new production
acceptance is claimed yet. The publication review document records the verified
Mermaid false-positive disposition and bounded packaging/rendering follow-up.
Historical artifact receipts retain their original source identities.


Follow-up verification before commit: 1,043 tests across 81 files pass. The first
full run exposed a new test's late ELK-import callback crossing test boundaries;
explicit import draining corrected isolation without relaxing call-count checks.
Independent focused run: 115/115 pass and no actionable implementation findings.
The expanded browser runner passes all 119 cases against the original qualified
archive pair, including all three literal Markdown image examples in each edition.
Clean rebuilt archives/images and hosted checks remain pending for the repaired
source. Root evidence: `/opt/agents/scratch/tmp/ops14-kilo/` (to be preserved with
source-bound qualification receipts before merge).


### Requalification complete — source aa3f62f

Clean source `aa3f62f9d33f42fdaf88e639a084a5fd990b6cb8` passes 1,043 tests,
both edition build orders, stale-output removal, untouched-edition preservation,
production root-dist compatibility and archive packaging. Fresh unpacked archives
pass 119 browser checks; freshly built, saved, reloaded Docker images pass the same
119 checks. Full/airgap payloads contain 319/317 verified files. All 25 local tool
actions, wordlists/fonts/file fidelity, six banner fonts, four Mermaid SVG/PNG
layout/theme export combinations and real DNS/blocked-network continuation pass.
The scratch harness's missing synthetic certificate was restored before these
successful runs; the earlier aborted harness run is not counted as qualification.

Durable evidence (1,400 hash-indexed files):
`/opt/agents/repos/work-logs/evidence/2026-12-06-opstoolbox-publication/pr32/review-aa3f62f/`.
See `receipt.json`, `EVIDENCE-SHA256SUMS`, `archive-browser.json`,
`image-browser.json`, and `images/*-id.txt`. Image IDs:
- Full: `sha256:16175adbd7fe78c8390a68cca6012cb044e1aec5deec505b1787c28323056f69`
- Airgap: `sha256:bfae402bec27255c9c286cab00bc40f5778071578de254cb0ca9ac0f929c4008`

Archive SHA-256 values:
- `6b3341bc91ac7bd959544f36be2e5948cb4170c739f1cd70c3945b02efa355eb  ops-toolbox-airgap-aa3f62f9d33f42fdaf88e639a084a5fd990b6cb8.tar.gz`
- `118844149a717177e5baa5ec5b0cf0adba35711e8f7746fbe46db380440f44a0  ops-toolbox-full-aa3f62f9d33f42fdaf88e639a084a5fd990b6cb8.tar.gz`

This follow-up commit only records receipts; application/build code remains the
qualified aa3f62f source. Publish the follow-up under existing authority; await
fresh hosted CI, preview and Codex/Kilo review before conditional merge. Production
and ML01a refresh remain subsequent actions, then 1.3 integration.


### Gate 1.4.6 reopened — second publication review

Don repeated the conditional merge/production/ML01a/1.3 authority. Kilo's
follow-up on 10ec4c2 completed with six new findings, so no merge occurred.
Actual-source/browser checks disprove the Iconify and ELK export claims. Three
confirmed runtime/packaging defects have bounded repairs and regression coverage;
the development/watch claim is being checked separately. Work continues in the
existing checkout. The eight obsolete checkout folders separately named by Don
were already removed, with their branches/history retained; no replacement
checkout folders were created for this review pass.


Second follow-up local checkpoint: 1,051/1,051 tests pass, 81 files, 14.70 seconds.
Independent review is clean (72 focused checks; final 3/3 real build/dev/Vitest
watch checks). Normal development already refreshed, while Vitest watch required
the bounded HMR-disabled restart hook. The artifact browser runner adds one local
icon-fallback case per edition, bringing its expected deterministic count to 121;
that expanded suite has not yet qualified fresh artifacts. No workflow, dependency
or product-theme changes. Source remains local pending fresh artifact qualification
and publication/re-review under existing authority.

During this checkpoint Don raised a visual mismatch in the already shipped 1.1
home page. The original workspace study used compact searchable/collapsible
navigation and tool panels; the November 22 spec added the console reference's
grouped home table. Current visual acceptance is under discussion. That concern
is separate from these bounded repairs; no speculative redesign was applied.

### Gate 1.4.6 — Clipboard and publication review follow-up

Kilo's review of `d83fb51` confirmed a clipboard error could disable valid
Mermaid downloads and identified two archive publication/cleanup edge cases.
Regression run before fixes: 4 failed, 73 passed. Focused after fixes: 82 passed
across renderer, packaging and shared clipboard suites. Tests cover first and
repeat publication when the checksum is blocked, restoration when the archive
rename fails, and the completed-publication diagnostic on cleanup failure.
Mermaid's chart styling remains in the roadmap and is unchanged here.

The follow-up on `82b9333` found only two rollback suggestions. Tests injected
transient and persistent sidecar locks with and without a previous checksum.
Four cases failed before the fix. All 62 packaging tests pass after bounded
rollback retries and the explicit destination/recovery diagnostic. The change
is confined to the archive helper and its tests. Runtime is unchanged.
