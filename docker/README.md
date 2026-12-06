<!--
---
title: "docker"
description: "nginx config for the self-host Docker image"
author: "VintageDon (https://github.com/vintagedon/)"
date: "2026-12-06"
version: "1.1"
status: "Active"
tags:
  - type: directory-readme
  - domain: infrastructure
  - tech: [docker, nginx]
---
-->

# docker

nginx server config consumed by the multi-stage `Dockerfile` at build time.

---

## 1. Contents

```
docker/
├── nginx.conf    # SPA-aware server block (prerendered routes + SPA fallback)
└── README.md     # This file
```

---

## 2. Files

| File | Description | Status |
|------|-------------|--------|
| [nginx.conf](nginx.conf) | nginx `server` block copied to `/etc/nginx/conf.d/default.conf`. Serves the per-route prerendered HTML when present and falls back to the SPA shell for unknown routes, mirroring `staticwebapp.config.json`. | ✅ Active |

---

## 3. Routing model

The selected edition prerenders `dist/<edition>/<route>/index.html` for admitted tool routes, category pages and `/about`; Docker copies that selected payload into its document root. The
`location /` block tests `$uri/index.html` **before** the raw path so a request like
`/subnet-calculator` resolves straight to the prerendered file instead of matching the
directory and issuing a 301 trailing-slash redirect. Only when no file and no prerendered
route matches does it fall through to `/index.html` (the SPA shell), where React Router
renders the 404 view. Hashed assets under `/assets/` and root static files are served
directly with immutable / revalidating cache headers and never rewritten to the shell.

---

## 4. Editions, build and offline transfer

The image accepts `OPS_EDITION=full` or `airgap`. Full currently contains 26 tools;
airgap admits the 25 tools declaring both local processing and offline capability.
DNS Lookup exists only in full and contacts Cloudflare only after explicit submission.

Build prerequisites are installed in the build stage: Node/npm and Python 3/Pillow
for edition-specific social cards. The runtime contains nginx and static payloads,
not the build tools. Building needs connected dependency/base-image access; offline
installation transfers a prebuilt image with `docker image save` / `docker image load`.

```bash
test -z "$(git status --porcelain --untracked-files=all)" || exit 1
OPS_RELEASE_SHA=$(git rev-parse HEAD)
docker build --build-arg OPS_EDITION=airgap \
  --build-arg OPS_SOURCE_SHA="$OPS_RELEASE_SHA" \
  --build-arg OPS_SOURCE_DIRTY=false \
  -t "ops-toolbox:airgap-$OPS_RELEASE_SHA" .
docker run --pull=never --rm -p 127.0.0.1:8080:80 "ops-toolbox:airgap-$OPS_RELEASE_SHA"
```

Keep the build checkout frozen. `.git` is excluded from the context, so explicit
source flags are assertions by the operator. Default no-argument Docker and Compose
builds instead select full and explicitly unknown/dirty provenance. Their manifests
record `sha: null`, `dirty: true`, `unverified: true`; they are smoke/development
images, not release images. Never substitute an invented revision or clean state.

The nginx process serves static files without external requests. Browser network
behavior is separate: container no-egress does not prove that tools make no external
requests. Both candidate images at `fc110ff9ce42908c6a59ff1c83b79e05e2298b1c`
passed save/load, health, route, asset and browser qualification. Publication remains separate. Follow the full [edition procedure](../docs/releases/editions.md)
for archive checksums, recorded image IDs, save/load, `--pull=never`, browser
qualification and rollback. A healthy nginx container alone is not offline proof.

---

## 5. Related

| Document | Relationship |
|----------|--------------|
| [Release editions](../docs/releases/editions.md) | Candidate build, checksums, offline image transfer and qualification |
| [Parent](../README.md) | Repository root (Self-Host section) |
| [`../Dockerfile`](../Dockerfile) | Multi-stage build that consumes this config |
| [`../staticwebapp.config.json`](../staticwebapp.config.json) | Azure SWA routing this config mirrors |
