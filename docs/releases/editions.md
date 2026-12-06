<!--
---
title: "Release editions"
description: "Prepare, verify and transfer full and airgap static artifacts and images"
author: "vintagedon"
date: "2026-12-06"
version: "1.0"
status: "Candidate preparation; runtime qualification blocked"
tags:
  - type: reference
  - domain: infrastructure
  - tech: [docker, nginx, vite]
---
-->

# Release editions

**Current status:** build and packaging support is implemented. Gate 1.4.4 is
blocked because Markdown Previewer and Mermaid image shapes attempt to fetch
remote images supplied in input.
These are not qualified or published 1.4 releases. The commands below prepare and
inspect candidates; successful packaging alone does not qualify an offline release.
The [1.4 specification](../specs/spec-m1-4-release-editions.md) defines the evidence
and operator review required before a proposed publication action.

## Edition contract

| Edition | Selection | Current tool count | Connected behavior |
|---------|-----------|-------------------:|--------------------|
| `full` | All validated registry entries | 26 | DNS Lookup sends the domain and record type to Cloudflare only after Look up |
| `airgap` | `processingMode === 'local' && offlineCapable === true` | 25 | DNS implementation, provider endpoint and discovery entry excluded |

Both selections have four nonempty categories. Counts and routes derive from
`src/lib/toolRegistry.js` through `selectEdition`, not a separate hard-coded list.
Airgap's direct `/dns-lookup` path displays Edition Unavailable without importing
DNS; unknown paths display NotFound. The local-only filter is available as a
capability filter and does not enforce a network boundary.

Local tools process input in the browser. DNS is a bounded, disclosed exception:
the browser contacts the fixed Cloudflare endpoint on explicit submission, omits
credentials and referrers, and the app keeps no query history. The provider can
observe the request and client address. There is no application backend, analytics,
telemetry or third-party runtime script added by these builds.

An nginx container serving files without outbound requests proves only server
behavior. A browser loading that site runs separately and may initiate requests.
Offline qualification requires zero external **attempts**, successful local tool
results, and complete lazy assets in a fresh browser; blocking a request after it
is attempted does not satisfy that requirement. The current Markdown and Mermaid blockers are
why admission metadata and static checks are not a release guarantee.

## Build prerequisites and source identity

Use Node 22.12 or newer and npm 12.0.2, Git, Python 3 with Pillow, and GNU tar.
`generate_og_card.py` imports Pillow to create each edition's social card. Install
Python/Pillow in the build environment, not globally as part of the application.
For example, an existing Python virtual environment with Pillow is sufficient if
its `python3` is on `PATH`. Docker installs its own Python/Pillow build prerequisites.
Static serving needs none of Node, npm, Python or Pillow.

Use a clean checkout at the intended commit. Leave both source assertion variables
unset for a normal Git build so provenance comes from the actual checkout:

```bash
unset OPS_SOURCE_SHA OPS_SOURCE_DIRTY
npm ci
npm test
npm run build:full
npm run build:airgap
node scripts/verify-editions.mjs dist/full full
node scripts/verify-editions.mjs dist/airgap airgap
```

Independent staging directories protect the other edition. Failed qualification
preserves previous outputs. Before replacement, Git builds compare the revision,
dirty state (including staged, unstaged and untracked files) and actual lockfile
hash with the initial values; a change aborts. Ignored generated artifacts do not
make the source dirty. Keep the checkout stable throughout a release build.

Use a **separate clean checkout at the same commit** for compatibility verification:

```bash
npm ci
npm run build
GITHUB_SHA=$(git rev-parse HEAD) DEPLOYMENT_RUN_ID=local-edition-check \
  node scripts/verify-deployment.mjs create dist
npm run preview
```

This full build produces root-level `dist/index.html`, preserving the existing
CI/deployment layout. It refuses a `dist/` containing `full` or `airgap` directories
rather than deleting edition outputs. Preview defaults to root `dist/`; to inspect
an explicit edition, use `npm run preview -- --outDir dist/airgap` (or `dist/full`).

## Payload and checksums

Every selected output contains:

- Bundled JS/CSS/fonts and lazy assets, per-route HTML, category pages and About.
- `sitemap.xml`, `llms.txt`, `robots.txt`, `og.png` and `social-card.json` inputs.
- `module-inventory.json`, with emitted chunk modules and supplemental compilation inputs, without host-specific absolute paths.
- `edition-manifest.json`: edition, source SHA/dirty state, lockfile hash, toolchain, admission rule, selected IDs/routes/categories/counts and payload hashes.
- `SHA256SUMS`, `LICENSES/`, `SERVING.md` and an nginx configuration.

The manifest hashes payload files but excludes itself and `SHA256SUMS`.
`SHA256SUMS` includes the manifest but excludes itself. This avoids circular hashes.
The archive's separate checksum covers the compressed transfer file. License
notices include the project, emitted npm dependencies/fonts, Sentinel attribution
and bundled wordlist attribution.

Run `verify-editions.mjs` from the matching source revision: it compares an artifact
against that revision's registry as well as checking its files and manifest.
`sha256sum -c` verifies integrity without needing repository code or Node; it does
not substitute for registry checks or browser qualification.

## Static archives and local serving

From the clean build checkout:

```bash
npm run package:edition -- dist/full artifacts
npm run package:edition -- dist/airgap artifacts
```

Names are `ops-toolbox-<edition>-<40-character-source-SHA>.tar.gz` with matching
`.sha256` files. The package command verifies the output before archiving it.
Dirty sources are rejected unless `--allow-dirty` is explicitly supplied; that
produces a `-dirty` development name and is not a release qualification override.
Unverified source is always rejected, even with `--allow-dirty`.

Transfer the selected archive and its checksum together. On the destination,
replace the placeholder with the SHA from the candidate receipt:

```bash
OPS_RELEASE_SHA=REPLACE_WITH_40_CHARACTER_SOURCE_SHA
OPS_ARCHIVE="ops-toolbox-airgap-$OPS_RELEASE_SHA.tar.gz"
sha256sum -c "$OPS_ARCHIVE.sha256"
mkdir -p ops-toolbox-airgap
tar -xzf "$OPS_ARCHIVE" -C ops-toolbox-airgap
(cd ops-toolbox-airgap && sha256sum -c SHA256SUMS)
```

Use `full` in the filename for the full edition. Place the extracted contents in
an already installed HTTP server's document root. Adapt the included `nginx.conf`
to that root and local listen address, retaining SPA fallback and `/assets/` 404
behavior. Use HTTP, not `file://`. Verify a deep tool link, an excluded/unknown path,
a hashed asset and discovery files. A generic file server that returns 404 for
application routes is insufficient. Complete runtime tests before distribution.

## Docker candidates and explicit provenance

Build images on a connected build host. Docker needs base images and dependency
repositories; building from source is not the offline installation procedure.
The runtime has the entire static payload and nginx, without build tools.

Because `.git` is excluded from the Docker context, source flags are operator
assertions. Use a frozen, clean checkout and supply the actual full SHA and dirty
state; the container cannot independently establish that they describe the context.
Do not label a dirty checkout clean. Record the actual image ID and exported bytes,
since base-image tags alone do not identify a built image.

```bash
test -z "$(git status --porcelain --untracked-files=all)" || exit 1
OPS_RELEASE_SHA=$(git rev-parse HEAD)
mkdir -p artifacts
for OPS_RELEASE_EDITION in full airgap; do
  OPS_IMAGE="ops-toolbox:$OPS_RELEASE_EDITION-$OPS_RELEASE_SHA"
  docker build --build-arg OPS_EDITION="$OPS_RELEASE_EDITION" \
    --build-arg OPS_SOURCE_SHA="$OPS_RELEASE_SHA" \
    --build-arg OPS_SOURCE_DIRTY=false -t "$OPS_IMAGE" .
  docker image inspect "$OPS_IMAGE" > "artifacts/$OPS_RELEASE_EDITION-image-inspect.json"
  docker image inspect --format '{{.Id}}' "$OPS_IMAGE" > "artifacts/$OPS_RELEASE_EDITION-image-id.txt"
done
```

A real SHA plus `false` is necessary for a distributable candidate but not sufficient:
clean-source tests and browser/runtime qualification must also pass. The manifest
records the lockfile actually built and Node/npm/Python/Pillow versions. Candidate
receipts should associate it with the image ID, exported image hash and test evidence.

For existing no-argument smoke checks, the Dockerfile explicitly defaults to
`OPS_EDITION=full`, `OPS_SOURCE_SHA=unknown`, `OPS_SOURCE_DIRTY=true`. Its manifest
records `source: {sha: null, dirty: true, unverified: true}`. Default Docker/Compose
builds are development smoke images, cannot be packaged as distributable archives,
and are never qualified release images. Missing provenance is not silently accepted:
only the explicit `unknown/true` pair enables this mode.

## Offline image save/load

On the build host, after candidate verification, export the selected image and
record its checksum. These are preparation instructions while qualification is blocked.

```bash
OPS_IMAGE="ops-toolbox:airgap-$OPS_RELEASE_SHA"
OPS_EXPORT="ops-toolbox-airgap-$OPS_RELEASE_SHA.image.tar"
docker image save -o "artifacts/$OPS_EXPORT" "$OPS_IMAGE"
(cd artifacts && sha256sum "$OPS_EXPORT" > "$OPS_EXPORT.sha256")
```

Transfer the image archive, checksum and `airgap-image-id.txt` to a host with Docker
already installed and the appropriate CPU architecture. No image pull or package
installation is part of runtime startup. Set the same source SHA there:

```bash
OPS_RELEASE_SHA=REPLACE_WITH_40_CHARACTER_SOURCE_SHA
OPS_IMAGE="ops-toolbox:airgap-$OPS_RELEASE_SHA"
OPS_EXPORT="ops-toolbox-airgap-$OPS_RELEASE_SHA.image.tar"
sha256sum -c "$OPS_EXPORT.sha256"
docker image load -i "$OPS_EXPORT"
test "$(docker image inspect --format '{{.Id}}' "$OPS_IMAGE")" = "$(cat airgap-image-id.txt)" || exit 1
docker run --pull=never --name ops-toolbox-airgap \
  -p 127.0.0.1:8080:80 -d "$OPS_IMAGE"
docker inspect --format '{{.State.Health.Status}}' ops-toolbox-airgap
```

Wait for the health check to become `healthy`; a successful process start alone
is not runtime proof. Browse `http://127.0.0.1:8080/`, exercise deep links and tools,
and verify all local assets with external browser requests denied and logged in a
fresh context. `--pull=never` prevents implicit pulls; it does not restrict browser
requests. Full follows the same transfer process with `full` in image/file names,
but DNS requires connectivity and must fail clearly when disconnected while local
tools remain usable. The bound localhost port is intentional; choose an approved
listen address for access from other machines.

## Qualification, publication and rollback

Qualification records must join one clean source SHA, lockfile/toolchain information,
static/archive hashes and actual image IDs/export hashes with tests and browser
request logs. Exercise all airgap routes and lazy assets in a fresh browser, including
wordlists, fonts, diagrams, file operations, Text Transformer and Subnet Calculator.
For full, prove explicit online DNS success, offline DNS failure and continued local
tool operation. Keep layout/theme checks and completed-query export evidence.

Retain the previous verified static archive and Docker export before replacement.
For static rollback, verify and extract the previous archive into a separate
release directory, then point the local server's document root back to that directory.
For Docker rollback, stop/remove only the deployment container, load the retained
image if needed, and rerun its exact tag with `--pull=never` and the same serving
configuration. Confirm the retained image ID and repeat health/deep-link checks.
No release rollback should depend on pulling a mutable remote tag.

Building, packaging and these instructions do not authorize publication. Gate 1.4.4
must first resolve the Markdown and Mermaid request blockers; publication then needs approval
for the reviewed artifacts and destination. CI workflow changes require their own
bounded approval.
