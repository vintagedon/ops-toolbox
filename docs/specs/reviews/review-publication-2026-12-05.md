---
title: "December 5 repair and CI publication acceptance"
description: "Hosted evidence closing specs 1.6 and 1.7 after operator-authorized publication"
date: "2026-12-05"
status: "accepted-with-documented-boundary"
tags:
  - type: reference
  - domain: [developer, testing]
---

# December 5 repair and CI publication acceptance

Don approved publishing the four completed branches and merging Ops Toolbox CI,
fonts and the specification package when reviews and checks were clean. Action
Registry receipt: `recibdzmYPD7JKRMP`. This record covers the two implementation
merges; it does not accept Sentinel's palettes or authorize their merge.

The original sealed implementation worklogs and local qualification sections
are historical snapshots taken before publication. Their pending hosted checks
are superseded by the dated acceptance below; their local test results remain
unchanged. Verification ran December 5 in America/New_York (December 6 UTC).

## 1.6 CI workflow — accepted

[PR #23](https://github.com/vintagedon/ops-toolbox/pull/23) merged as
`92ecaa57d93c059ff0b4196979dc7d8e9e25ecf0`, from reviewed head
`b1605541197f980be4b03828cad7137bfc7f59bf` (the original CI implementation plus
merged font repair). Issue #22 is closed.

- [Integrated PR run 47592135455](https://github.com/vintagedon/ops-toolbox/actions/runs/47592135455)
  passed its build/deploy and Docker jobs: 658 tests, build, real Docker image
  build/start, healthy container and all five HTTP/browser smoke checks.
- Its deploy log identifies the separate preview
  `https://mango-desert-0542ac90f-23.eastus2.4.azurestaticapps.net`;
  the deployment verifier passed there. This is neither the public domain nor
  the production Azure host.
- [Main run 47592403424](https://github.com/vintagedon/ops-toolbox/actions/runs/47592403424)
  passed build/deploy and Docker, including the real container health wait and
  all five smoke checks. Its verifier checked **184 files on each production
  host**. Independently fetched `https://opstoolbox.dev/deployment.json`
  returned HTTP 200, revision `92ecaa57d93c059ff0b4196979dc7d8e9e25ecf0`,
  run `47592403424-1`, and 184 files. This is a time-stamped observation;
  subsequent deployments naturally advance the manifest.
- Both runs have **zero annotations across their three job records** (including
  the skipped close job). Full logs contain none of the old Node action-runtime,
  undeclared Azure input, or floating runner migration warnings.
- [PR cleanup run 47592403748](https://github.com/vintagedon/ops-toolbox/actions/runs/47592403748)
  succeeded with the pinned Azure close action. A subsequent independent GET
  of the exact preview root and `/deployment.json` returned HTTP 404 and the
  identical 2,400-byte Azure “Not found” HTML, rather than the PR build.

Spec 1.0 **D1 and W1–W3 are closed** by this evidence. Docker was exercised on
GitHub's runner, not on ml01a. This proves image build/start/serving, not the
future air-gapped edition qualification or publication of a container image.

## 1.7 ASCII Banner — functional production acceptance

[PR #24](https://github.com/vintagedon/ops-toolbox/pull/24) merged as
`4d5b703480c97d45dbf38cc4d724b66d0ddcefa5`, from reviewed head
`f387e3e1b88113274cc6a4786361213181f2f26a`. Issue #20 is closed.
[Main run 47592087592](https://github.com/vintagedon/ops-toolbox/actions/runs/47592087592)
passed and verified **184 files on each host**. Independent public and origin
manifests both identified that merge and deployment run `47592087592-1`.
[Cleanup run 47592087624](https://github.com/vintagedon/ops-toolbox/actions/runs/47592087624)
also succeeded.

The committed `scripts/ascii-banner-smoke.mjs` was replayed using Node 22.23.5,
npm 12.0.2 and Chromium 156.0.8078.4 against the PR preview and production:

| Target | Result |
|---|---|
| [PR #24 preview run 47591632582](https://github.com/vintagedon/ops-toolbox/actions/runs/47591632582) | 19/19 checks passed |
| Azure production origin `https://mango-desert-0542ac90f.4.azurestaticapps.net` | 19/19 checks passed; no errors or forbidden requests |
| Public `https://opstoolbox.dev` | All 18 functional checks passed; final strict privacy check failed as explained below |

Standard, Big, Slant, Banner, Block and Doom all rendered through bundled chunks;
controls, clipboard and download behavior passed. No `/fonts/` fallback was
needed. The smoke derives expected output independently from figlet modules.

**Privacy remains open on the public domain.** Its edge-injected Cloudflare Web
Analytics beacon attempted a request to `static.cloudflareinsights.com`. The
smoke blocked that request and recorded its resulting console error, so the
strict public smoke exits 1. This is not a clean public privacy result. The
functional font defect is repaired; Cloudflare settings were not changed, and
edition air-gap acceptance remains future work under 1.4.

## Evidence retention

Public Actions links above retain build, deployment, Docker and cleanup logs.
The independently captured manifests, browser JSON receipts/stderr, complete
run logs, per-job annotation API responses and HTTP cleanup response bodies
are retained on ml01a under
`/opt/agents/repos/work-logs/evidence/2026-12-05-opstoolbox-publication/hosted-verification/`
with `SHA256SUMS`. Key receipts are `ci-main-provenance.json`,
`font-main-provenance.json`, `ci-warning-audit.json` and
`ci-post-cleanup-http.json`. This document preserves the relevant observations
in the repository without requiring access to that private evidence directory.
