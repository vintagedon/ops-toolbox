<!--
---
title: "Scripts"
description: "Edition builds, static metadata, packaging and deployment verification"
author: "VintageDon (https://github.com/vintagedon/)"
date: "2026-12-05"
version: "2.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: architecture
  - tech: [vite, javascript, python]
---
-->

# Scripts

Build-time scripts produce independently selected full and airgap applications.
Local tools process inputs in the browser; the full edition additionally contains
an explicitly requested, disclosed DNS lookup. No backend is added.

| File | Purpose |
|------|---------|
| [build-editions.mjs](build-editions.mjs) | Validates edition selection, compiles an isolated module graph, generates metadata/social cards, bundles notices and verifies the payload before replacing its output. |
| [verify-editions.mjs](verify-editions.mjs) | Checks provenance, selected tools/categories/routes, emitted module inventory, active remote resource patterns, exclusion mutations and complete file checksums. |
| [package-editions.mjs](package-editions.mjs) | Verifies and archives a prebuilt payload, then writes a separate archive checksum. |
| [prerender.mjs](prerender.mjs) | Generates route-specific HTML, canonical and social metadata from supplied selected entries. |
| [generate-meta.mjs](generate-meta.mjs) | Generates sitemap and llms discovery from the same selected entries. |
| [generate_og_card.py](generate_og_card.py) | Renders the approved Sentinel Sea social-card design using selected counts/privacy and bundled Inter typography. |
| [verify-deployment.mjs](verify-deployment.mjs) | Records source/run/file hashes and verifies every published file on Azure and the public host. |
| [docker-smoke.mjs](docker-smoke.mjs) | Checks the running nginx image's direct routes, SPA fallback and lazy-loaded browser behavior. |

## Build commands

Use the repository's recorded Node 22/npm 12 toolchain and `npm ci`. Social-card
rendering additionally requires Python 3 and Pillow with FreeType/WOFF2 support;
it uses the bundled Inter variable font, not a font CDN. The build records the
actual Node, npm, Python and Pillow versions in its manifest. Tar is required for
archive creation. These are build dependencies, not runtime requirements.

```bash
npm run build:full
npm run build:airgap
node scripts/verify-editions.mjs dist/full full
node scripts/verify-editions.mjs dist/airgap airgap
node scripts/package-editions.mjs dist/full artifacts
node scripts/package-editions.mjs dist/airgap artifacts
```

`npm run build` remains the full compatibility build at `dist/` root for existing
Azure deployment and Docker smoke behavior. It refuses an output containing
`dist/full/` or `dist/airgap/`; run that compatibility check in a separate clean
checkout. Explicit editions use separate `.generated/editions/` staging areas and
replace only their own output after verification. Failure leaves previous outputs
intact. Full and airgap may be built in either order.

Each payload contains:

- Selected route HTML, JavaScript, styles, fonts, wordlists and other static assets.
- `edition-manifest.json`: source SHA/dirty state, lockfile hash, toolchain,
  admission rule, tool IDs, category/route inventory, social-card inputs and hashes.
- `SHA256SUMS`: hashes every payload file and the manifest, excluding only itself.
- `module-inventory.json`: compilation modules tied to emitted files, including
  supplemental CSS/asset inputs; this is build evidence, not a runtime request list.
- `LICENSES/`: project/Sentinel notices, emitted npm package metadata and license
  files, and wordlist attribution. Original wordlist headers remain unchanged.
- `SERVING.md` and SPA-aware `nginx.conf` for an already available local HTTP server.

The manifest excludes itself and `SHA256SUMS` from its internal file hashes, so
there is no circular hash. The archive's `.sha256` file hashes the finished archive
separately. Archive names include edition and the full source commit; dirty
outputs require explicit `--allow-dirty` and include `-dirty` in their names.
They are development artifacts, not qualified releases.

When `.git` is excluded (for example a Docker build context), supply both
`OPS_SOURCE_SHA` and `OPS_SOURCE_DIRTY=true|false`. Missing metadata fails; it is
never treated as clean source. The default no-argument Docker smoke build explicitly
uses `OPS_SOURCE_SHA=unknown` and `OPS_SOURCE_DIRTY=true`; its manifest records
`source: {sha: null, dirty: true, unverified: true}`. This mode preserves CI smoke
compatibility without copying `.git` or inventing a revision. It cannot be packaged,
even with `--allow-dirty`, and is not a qualified release image. Actual release
images must supply a real source SHA and clean state. The lockfile hash is computed from the actual
copied lockfile. Image IDs and image-export checksums are external receipts because
an image cannot embed its own final digest.

## Verification limits

The verifier checks the actual emitted module graph as well as all payload files,
including maps. Airgap rejects connected component modules/chunks, provider
endpoint strings, connected discovery labels and literal active remote fetch,
WebSocket, worker, import, HTML and CSS resource references. Neutral excluded paths
remain allowed for local edition explanations. Ordinary canonical and documentation
links are not requests. The report lists request mechanism names for inspection.
These static checks complement, and do not replace, the required fresh-browser
qualification that blocks/logs every off-origin request while exercising all tools.

Default fixture tests require neither `dist/` nor a browser. Actual archive/image
checks, both build orders and offline browser tests are separate qualification
commands recorded in the spec worklog.

## Public-domain verification

The public domain's Cloudflare-managed `robots.txt` prefix is handled narrowly by
`verify-deployment.mjs`: the remaining origin bytes must match exactly. All other
files, manifests, Azure origin and preview domains retain exact-byte checks. This
does not validate or change edge-owned crawler or analytics settings.

## Related

- [Architecture](../docs/architecture.md)
- [Edition distribution instructions](../docs/releases/editions.md)
- [Canonical registry](../src/lib/toolRegistry.js)
- [Release-edition specification](../docs/specs/spec-m1-4-release-editions.md)

Git-derived builds resample the revision, dirty state and actual lockfile hash
immediately before replacing the selected output. If any changed during the
build, qualification aborts and both existing editions remain intact. Explicit
container provenance remains an operator assertion because the Docker context
excludes `.git`.
