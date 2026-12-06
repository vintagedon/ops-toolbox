---
title: "1.4 Full and air-gapped releases"
description: "One source tree with explicit connected capabilities and offline distributions"
date: "2026-12-05"
version: "0.6"
status: "reviewed"
tags:
  - type: specification
  - domain: architecture
---

# 1.4 Full and air-gapped releases

v0.3 (Claude, 2026-11-22, batch approval `recqF2TzzUDjAc4su`) placed editions before
cloud planning. v0.4 (2026-12-05) hardens that scope for the December package with
explicit artifact boundaries, test evidence, ownership and publication limits.
Specification preparation does not itself authorize feature dispatch.
v0.5 (2026-12-05) clarifies partial preparation, the shared registry selection seam
and self-contained unit tests; scope and dependent integration gates are unchanged.

## Approved execution amendment

The operator approved bounded renderer repairs and CI prerequisites during the 1.4
run, after browser probes found automatic remote-image requests in existing tools.
This amendment permits Markdown and Mermaid resource-policy fixes before rendering,
with focused regression/browser tests and narrow tool documentation. Preserve
ordinary Markdown, explicit navigation links, diagrams, styling and SVG/PNG exports;
bring any necessary additional feature restriction back for review. Removing
automatic resource loads is the approved behavior change. Do not globally patch
browser APIs or shared DOMPurify state. The separate Mermaid unmount race (#31)
remains outside this amendment. Relevant additional files are
`src/lib/markdownUtils.js`, `src/lib/mermaidSourcePolicy.js`,
`src/tools/mermaid-renderer/MermaidRenderer.jsx`,
`src/tools/mermaid-renderer/config.js`, their focused `tests/lib/` and `tests/tools/`
tests, and the existing Markdown/Mermaid tool documentation. No dependency refresh
or new backend/provider is authorized.

The same approval permits only the reviewed CI prerequisite step in
`.github/workflows/azure-static-web-apps-mango-desert-0542ac90f.yml`: create an
isolated Python virtual environment, install Pillow 13.0.0, and add its bin directory
to PATH before the existing build. Correct the stale air-gapped-default comment in
`docker-compose.yml`; preserve its behavior. Other workflow/publication restrictions
remain. Keep the admission rule and literal zero-external-attempt gate unchanged.
This explicit amendment supersedes the corresponding file exclusions below only
for those repairs. It does not authorize publication, push, readiness or merge.

## Outcome

Produce two independently verified builds from one source commit and lockfile.
The full edition contains existing local tools plus DNS Lookup (accepted by the
operator 2026-11-15 05:07 as the first connected tool). Airgap admits exactly tools
with `processingMode === 'local' && offlineCapable === true`. The full edition's
local-only filter uses the same predicate as a browsing aid; it is not network
isolation. Remote and hybrid tools are excluded even if marked offline capable.
Missing/invalid metadata fails validation rather than defaulting into airgap.

Qualify the tools at this spec's integrated starting commit plus DNS. The existing
Subnet Calculator remains a local tool in both builds; do not omit it while
waiting for 1.3. Spec 1.3 subsequently upgrades that route and qualifies the final
artifacts again. Existing tool IDs, paths and categories remain unchanged.

## Package ownership and execution

Read [the release package contract](release-package-contract.md). Spec 1.1 owns
canonical data-only registry semantics/filter helpers, shell, themes and category
routes; this spec owns edition entry selection/manifests, packaging and DNS. Pure
DNS and edition preparation may run in parallel after contract review. Final
integration/qualification is **1.1 → 1.4 → 1.3**. Consume the merged/pinned Sentinel
baseline only through 1.1; independent preparatory work is not final UI acceptance.

At dispatch record the issue, approved spec revision, startup SHA, branch, 1.1
integration SHA, Sentinel pin and toolchain in
`work-logs/worklog-YYYY-MM-DD-release-editions.md`. During independent DNS/edition
preparation, the 1.1 integration SHA and merged Sentinel pin may be explicitly
**pending**. They are mandatory before gate 1.4.2 UI integration and final build/
qualification gates; pending entries do not prevent pure parsing/adapter tests or
isolated build preparation. DNS preparation need not complete edition admission or
shared-helper integration; those wait for 1.1. Pure parsing/adapter work and isolated
build fixtures/scripts may use gate-labelled `-prep` commits and worklog checkpoints
without claiming gate completion. Production registry/shell wiring remains deferred
to its integration gate. Default branch is
`task/1-4-release-editions`; an operator-designated package branch supersedes it.
Each completed gate ends with one local commit referencing `1.4.N` and a worklog
checkpoint, distinct from any explicitly labelled partial preparation.
The package integrator serializes registry, App, build metadata and package/lock
edits; overlapping work does not authorize independent contract changes.

Use Node 22 (at least 22.12.0) / npm 12.0.2 for CI parity, through
`npx -y -p node@22 -p npm@12.0.2 -- <command>` where needed. Record actual
`node -v`/`npm -v`, run `npm ci` and retain the committed lockfile. Reuse installed
browser/test tooling. Container checks require a working
container runtime; if unavailable, preserve static-artifact progress and report
container evidence as unavailable. It is not a passed release gate. Prefer native
fetch, AbortController and existing dependencies; adding a package requires a
bounded scope amendment, not a general dependency refresh.

Default unit tests use self-contained fixtures and require neither pre-existing
`dist/` output nor installed browsers. Build-script unit tests generate temporary
fixtures. Actual built-artifact/browser qualification runs via separately recorded
explicit commands; missing output/browser prerequisites remain open evidence, not
silently skipped passing tests.

## Scope

### Modify or add

- `src/lib/dnsLookup.js`, `src/lib/dnsClient.js`, `src/tools/DnsLookup.jsx`: pure
  response normalization, narrow network adapter and lazy connected UI.
- `src/lib/editionManifest.js`, `scripts/build-editions.mjs`,
  `scripts/package-editions.mjs`, `scripts/verify-editions.mjs`: validated edition
  descriptors, build inputs, packaging and artifact checks. Generated files stay
  under ignored `.generated/`, `dist/` or `artifacts/`, not a second source registry.
- `src/pages/EditionUnavailable.jsx`: local neutral explanation for excluded routes.
- Integrator-owned `src/lib/toolRegistry.js` (DNS entry), `src/App.jsx`,
  `src/main.jsx`, `vite.config.js`, `package.json`, `scripts/prerender.mjs`,
  `scripts/generate-meta.mjs`, `index.html`, `.gitignore`, `.dockerignore`:
  edition inputs, output directories, accurate privacy and generated-file handling
  only. Reuse 1.1 helpers/category routes; do not reimplement their semantics.
- `scripts/generate_og_card.py`, `public/og.png`: edition-aware count/privacy
  inputs and the default full social card, preserving 1.1's approved design.
  Generate edition-specific cards into each build's selected output; do not mutate
  a shared public asset during parallel edition builds.
- `Dockerfile`, `docker/nginx.conf`, `docker/README.md`: explicit edition selection,
  complete static payload and SPA serving. Preserve separately approved 1.6 checks.
- `src/pages/About.jsx`, `src/components/ToolLayout.jsx`: edition/privacy wording
  only in existing About/footer surfaces, not shell redesign.
- `tests/lib/dnsLookup.test.js`, `tests/lib/dnsClient.test.js`,
  `tests/lib/editionManifest.test.js`, `tests/tools/DnsLookup.test.jsx`,
  `tests/pages/EditionUnavailable.test.jsx`, `tests/pages/About.test.jsx`,
  `tests/lib/toolRegistry.test.js`, `tests/App.test.jsx`,
  `tests/scripts/editionBuilds.test.js`, `tests/editions/README.md`,
  `tests/editions/releaseEditions.test.js`: contract, race/error and artifact/browser
  coverage. Extend existing category/build tests from 1.1 only for edition parity.
- `README.md`, `docs/architecture.md`, `docs/apps/tool-reference.md`,
  `docs/releases/README.md`, `docs/releases/editions.md`, `src/lib/README.md`,
  `src/tools/README.md`, `scripts/README.md`, `tests/scripts/README.md`: accurate
  edition/network/distribution instructions and inventories. This spec, its
  worklog and `docs/specs/reviews/review-m1-4-release-editions.md` for decisions.
- `AGENTS.md`, restricted to **Project Identity / Purpose** (edition/count/privacy
  wording), **Architecture / toolRegistry and App entries** and **Adding a Tool /
  steps 1 and 3** (capability declaration and build-selected lazy imports),
  **Documentation / tool-reference count**, **Key Constraints / 100% client-side
  and Privacy-first** (local tools versus explicitly requested DNS), and
  **Repository Structure / tools count**. This is documentation of the accepted
  1.4 behavior, not a broader API exception. Preserve no backend/API-functions,
  telemetry, analytics and third-party-script prohibitions, 1.1's theme language,
  workflow approval, execution/push posture and every other instruction.

### Do not touch

- `.github/workflows/` under this spec. Don's 1.6 approval covers the bounded 1.6
  workflow work, not new edition publication or release automation. Propose any
  additional workflow diff in the review surface and obtain explicit approval
  before applying it; keep local builds/archives/images moving meanwhile.
- Theme tokens, settings behavior, category identifiers, 1.1 shell layout, existing
  tool IDs/paths, planner implementation or other tools' business logic.
- `package-lock.json` unless an integrator-approved package amendment actually
  changes dependency resolution. Build scripts alone do not require lock churn.
- Cloud APIs, login, proxies/backends, telemetry, analytics, query history,
  automatic retries, paid APIs, service workers or a `file://` compatibility layer.
- Public releases, uploads, image pushes, deployment, PR readiness or merges
  without the operator's explicit authority for that action.

## DNS contract

DNS Lookup takes a user-entered domain and A, AAAA, CNAME, MX, NS or TXT type,
with explicit **Look up**, a response/status table and copy/export. Register it
once as `dns-lookup`, path `dns-lookup`, category `Networking`,
`processingMode: remote`, `offlineCapable: false`. Metadata contains no endpoint
or adapter import. Gate 1 verifies Cloudflare's current documented browser-compatible
DNS-over-HTTPS JSON endpoint, CORS behavior and terms using official sources and
an actual browser request. Record provider URL, verification date and evidence.
If unsuitable, stop for an operator decision; do not silently switch providers.

Show the provider and disclose that the entered domain is sent there before
Look up. Do not query on load, typing, route navigation or export. Reject malformed
inputs locally, without network; define the domain validation/normalization rules
at gate 1 and test them. Accept a hostname, not a URL with credentials/path. Do
not market DNS lookup as reachability or security validation.

The narrow adapter sends only the normalized name/type to the approved endpoint,
with no application credentials or saved history. Do not include inputs in app
URLs/storage/logs. Use a finite timeout documented at gate 1, cancel on user action
and unmount, and ignore every stale success/error after a newer request. Distinguish
HTTP/network failure, timeout, cancellation, malformed response, NXDOMAIN and
successful empty answers. Render TXT/other answer text as text; never HTML. Copy
uses shared primitives; CSV export escapes fields and neutralizes formula prefixes.
Exports represent the selected result and query/type/provider, not pending or stale
responses. Local full-edition tools keep working when DNS or the network fails.

## Build and distribution contract

Provide explicit `build:full` and `build:airgap` producing isolated `dist/full/`
and `dist/airgap/`. Preserve `npm run build` as the full build at **`dist/` root**
(`dist/index.html`, route HTML and assets) for existing Azure `app_location: dist`,
`verify-deployment.mjs` and 1.6 smoke checks; it must not become a wrapper leaving
only `dist/full/index.html`. No workflow edit is needed for this compatibility.
Generate into edition-specific staging directories, clean only the selected
output and keep full/airgap staging independent. Run the root compatibility build
in a separate clean checkout/output workspace; reject invocation over `dist/`
containing edition subdirectories rather than erasing or deploying them. Isolated
edition builds may proceed independently. Test both explicit edition build orders
and ensure manifests/checksums contain only the selected artifact payload.
At integration, select the single registry seam used by all discovery surfaces
through registry-module replacement/aliasing in the allowed Vite/App paths. Home,
navigation, search, categories and NotFound suggestions must not bypass it by
importing a separate full list. At the integrated source SHA derive each edition
registry, component import map, categories, counts and discovery inputs from the canonical registry. A build-time
selected import graph must prevent connected code from entering airgap. A runtime
filter over App's full lazy-import map is insufficient. Validate before bundling
and inspect all emitted files after bundling, including maps, assets and archives.

Airgap must contain no DNS implementation/adapter, connected lazy chunk, provider
endpoint string or connected-tool discovery entry in home, navigation, category
pages, sitemap or llms metadata. A **neutral excluded-route descriptor** derived
from the same registry may retain only the excluded path and edition-unavailable
state. This lets `/dns-lookup` render a local edition explanation through SPA
fallback without importing DNS code. Such route matching metadata is allowed;
it is not an available-tool listing, a tool count or a prerendered DNS tool page.
Unknown URLs still render NotFound. Test both cases. Do not duplicate a manually
maintained connected-route catalog or copy provider labels/endpoints into the stub.

Category pages and discovery lists use admitted tools only, with a deterministic
policy to omit empty categories. Ordinary documentation/source links and canonical
URLs are not provider endpoint leaks; they must not trigger runtime requests.
Inspect active request mechanisms and the emitted module inventory as well as
string scans. Require a scan fixture that intentionally adds the DNS endpoint or
connected chunk to an airgap artifact and fails verification, so empty grep output
is not the entire exclusion proof.

About, footer, root/per-route metadata, README and AGENTS must agree: all local tools
process inputs locally; DNS sends a domain to its disclosed provider only on an
explicit action. No blanket “data never leaves” claim applies to the full edition.
Browser-only processing is compatible with a disclosed connected tool; no backend
is added. Count tools/categories from selected registry data, never copied numbers.
Social cards follow the same rule: retain 1.1's visual design, generate the correct
count and edition-qualified privacy wording for each output, and inspect both
rendered images. A pre-DNS count or unconditional air-gap claim must not survive
in the full edition's card.

Package prebuilt static archives for a **local HTTP server**, including every asset,
font, wordlist, lazy chunk, SPA-aware nginx configuration and serving instructions.
No Node/npm/internet is required to run an archive with an already available local
HTTP server. State that prerequisite; do not silently require an online install.
Direct `file://` use is not promised. Produce separately named full and airgap
container images and document offline `save`/`load` transfer. Build/package steps
may access registries; runtime airgap artifacts must not. Docker's default build
remains the full edition and passes 1.6's unchanged smoke contract. Add an explicit
edition selector whose build stage chooses the corresponding output and whose
runtime stage copies only that payload into nginx's document root. Record and test
the full/airgap image commands; neither image serves nested edition directories.

Each archive/image has edition, source SHA, selected tool IDs, rule for admission,
toolchain and lockfile hash, file checksums and bundled license notices. Emit a
machine-readable manifest and a SHA-256 checksum list outside the files it hashes;
do not create circular self-hashes. Hash final archive/image exports separately.
Distinguish source commit from dirty working-tree builds; a distributable artifact
must trace to the qualified commit. Use the same source and lockfile for both.

## Gates and acceptance

### Gate 1.4.1 — Provider and edition data

Verify official DNS documentation, terms and actual browser CORS; record evidence
and resolve the timeout/input contract. Add edition data validation and fixtures
for all six processing-mode/offline combinations, plus missing/invalid metadata.
Only local/true admits to airgap/local-only. Assert existing IDs/paths/categories
are preserved and the DNS addition is unique. Capture the starting registry set;
qualify existing Subnet Calculator, not 1.3's later planned behavior. Review privacy
copy and neutral excluded-route descriptors before generating entry points.

### Gate 1.4.2 — DNS adapter and workspace

Implement pure parsing, narrow networking and lazy UI using 1.1 components.
Deterministic tests cover every query type, empty/NXDOMAIN/malformed answers,
HTTP failure, timeout, cancel/unmount, and reversed response order (old success
and old failure after a new success). Assert zero requests before explicit action,
after invalid input and on export; check exact transmitted parameters. Confirm
hostile TXT records render inertly and hostile CSV cells are neutralized. A real
provider browser query proves CORS/response behavior, recorded separately from
unit tests; external uptime is not a unit-test dependency.

### Gate 1.4.3 — Separate built artifacts

Generate build-selected module maps, output directories, manifests, archives and
images. Full includes DNS; airgap includes every admitted local tool and excludes
connected implementations/endpoints/discovery. Verify the default `npm run build`
still produces root-level `dist/index.html` and per-route HTML for existing CI, and
run 1.6's smoke checks against the default full image. Verify tool, category, prerender,
sitemap and llms parity against the same edition registry; count non-tool routes
separately. Verify each social card's generator inputs and visually inspect its
count/privacy copy against that edition's manifest. A direct excluded path displays the local explanation and unknown paths
display NotFound without fetching connected chunks. Test a planted endpoint/chunk
leak is detected. Remove stale files from the selected output before each build
without deleting the other edition; an earlier full chunk cannot survive in airgap. Inspect archive contents and manifests, not just `dist`.

### Gate 1.4.4 — Runtime and installation qualification

From a clean checkout, `npm ci`, `npm run test`, `npm run build:full` and
`npm run build:airgap` pass. Separately verify `npm run build` and
`node scripts/verify-deployment.mjs create dist` in a clean checkout, preserving
existing deployment and 1.6 smoke behavior without changing workflows. Serve unpacked archives and run each image using the
documented commands, with deep links and static/lazy assets verified. Container
inspection records actual image IDs/digests; a successful Dockerfile parse is not
runtime proof. Test an offline image save/load run where the runtime cannot pull.

In a fresh browser context with no warmed cache or service worker, allow only the
local origin and reject/log every other request. Visit every airgap tool route,
home, About and each emitted category route. Exercise late-loaded wordlists,
bundled fonts, ASCII Banner fonts, diagrams, Text Transformer, representative file
imports/downloads and current Subnet Calculator. Assert both zero external request
attempts and successful results: a silently failed local asset is not offline
success. No font/asset fixture may mask a broken release payload. If a separately
owned repair is needed, block the affected qualification and hand it to that owner.

For full, record an online DNS success, then block external requests and prove DNS
reports failure while representative local tools still work. At 320 px and desktop,
check DNS keyboard/focus, loading/error/cancel states and result overflow in every
1.1 theme. Verify copied/downloaded results are from the latest completed query.
Keep request logs, route inventory, screenshots and artifact checksums with evidence.

### Gate 1.4.5 — Publication review

Prepare local artifacts, checksum-verification instructions, version naming and
rollback instructions. Reconcile README/AGENTS/About/footer/build metadata against
the two editions. Review entries enumerate outstanding decisions, evidence and
exact proposed action. Additional CI/release-workflow work needs its own bounded
approval; 1.6's approval is not reusable authorization. Publication needs explicit
operator authorization of the reviewed artifacts/destination. Neither missing
publication permission nor an unapproved workflow prevents local artifact work.
Do not call preparation a published release.

### Gate 1.4.6 — Closeout and handoff to 1.3

Seal the worklog with startup/final SHAs, gate commits, integrated 1.1 reference,
provider verification, exact commands/results, manifest/checksum paths, runtime
and browser evidence, and scope-diff review. Prepare a draft PR body with
`Closes #N`; commits stay local pending the operator's push/review process.
Record unavailable/failed evidence as open, never waived. Hand 1.3 the edition
entry/manifest contract and runnable qualification commands. Its final integration
must rerun exclusion/runtime checks and regenerate final hashes; these earlier
artifacts do not certify an updated planner.

## Stop conditions

Stop the affected gate for unavailable/unsuitable provider terms or CORS, an
unmerged/unqualified 1.1 UI dependency, undefined registry metadata, connected code
or request attempts in airgap, broken bundled assets, missing required container
proof, failing regressions, or a required dependency/workflow change outside scope.
Record evidence and the smallest decision in the review document. Continue
independent local work; do not introduce a proxy, runtime hiding, warm-cache proof,
waiver, publication or unrelated repair to make acceptance appear green. The
executor may choose generation internals and archive format within this contract,
not alter admission semantics, tool scope or publication authority.
