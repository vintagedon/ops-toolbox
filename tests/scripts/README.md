<!--
---
title: "Deployment Verification Tests"
description: "How to run the deployment verification suite that checks served content, metadata, and SPA fallback behavior"
author: "VintageDon (https://github.com/vintagedon/)"
date: "2026-09-20"
version: "1.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: testing
  - tech: [vitest, azure-swa]
related_documents:
  - "[Deployment verification test](verifyDeployment.test.js)"
  - "[Deployment scripts README](../../scripts/README.md)"
---
-->

# Deployment verification tests

`verifyDeployment.test.js` uses a local HTTP server to check matching content, stale deployment metadata, corrupted JavaScript, and an HTTP 200 SPA fallback returned for a missing asset. Run with `npm test -- tests/scripts/verifyDeployment.test.js`.

Cloudflare cases verify the public domain's marked robots.txt prefix while rejecting
changed origin rules, extra unmarked rules, malformed prefixes, wrong host/response
metadata, and prefixed application files. Tests route requests to the local fixture;
they do not contact production.

## Edition artifacts

`editionBuilds.test.js` creates temporary fixtures and injects only the compiler
and card renderer. It does not need existing `dist/` output, an installed browser,
network access or a container daemon. It covers isolated build orders, stale-file
removal, preservation on failure, compatibility-root rejection, provenance,
non-circular hashes, route/discovery parity, license notices and static archives.
Negative fixtures plant endpoint, connected chunk/module/discovery and active
remote resource leaks after refreshing hashes; each must still fail qualification.

Run: `npm test -- tests/scripts/editionBuilds.test.js`. The real compiler, rendered
cards, unpacked archives, actual container images and fresh-browser offline actions
remain separate gates; mocked compiler success does not qualify a release.

Explicit unknown-source Docker smoke fixtures verify that `unknown/true` remains
visibly unverified, cannot masquerade as clean provenance, and cannot be packaged
even with the dirty-development override. Missing provenance still fails.

Injected mid-build revision, dirty-state and lockfile mutations must each reject
the staged artifact while preserving both existing edition outputs. A stable
Git checkout and explicit container provenance remain accepted.


Archive safety cases cover POSIX/Windows output containment and preserve an existing
archive/checksum when an injected tar process fails after writing partial output.
`editionWatch.test.js` runs `editionWatch.fixture.mjs` in an isolated temporary
project with the real Vite watcher. It changes registry capabilities in both
directions and executes the resulting bundles to verify registry, component and
excluded-route parity. It needs no browser or network and leaves the real registry
untouched. Run with `npm test -- tests/scripts/editionWatch.test.js`.
