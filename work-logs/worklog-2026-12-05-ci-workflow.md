---
title: "CI workflow execution"
date: "2026-12-05"
status: "locally-qualified"
tags:
  - type: worklog
  - domain: architecture
---

# CI workflow execution (1.6)

Authority: Don approved the December 5 package and clarified direct Codex execution. Existing explicit workflow approval retained. Tracking #22. Base a034c8203f09172f4822c2b67c241698751e54f5; branch task/1-6-ci-workflow on ml01a. Prior Kilo attempts ended from HTTP429 without source edits; no Kilo executor remains active. Local commits only; hosted CI and production acceptance remain pending.

Runtime: Codex current chat; model identity/usage unavailable from native metadata. Toolchain Node22.23.5/npm12.0.2. Repository-specific worklog, gate and no-push conventions override generic lifecycle archive/publication.

## Gate1.6.1

Verified exact upstream refs before editing:

```text
3d3c42e5aac5ba805825da76410c181273ba90b1	refs/tags/v7.0.1
949feb2413d6458794dcd2491c4babbbce0c15c1	refs/tags/v7.1.0
4d27395796ac319302594769cfe812bd207490b1	refs/heads/v1
```

Applied frozen SHA pins and ubuntu26.04 only. Every line other than uses/runs-on remains byte-identical to base; programmatic comparison passed. YAML/action-reference validation recorded with final gate checks. No inputs, conditions, triggers or verify steps changed.

## Gate1.6.2

Added scripts/docker-smoke.mjs. Valid nginx-equivalent local server: five checks passed (home title, direct Text Transformer title, unknown shell, browser NotFound, loaded Mermaid lazy chunk/heading). Chromium156.0.8078.4 via installed Playwright1.64 driver; Node22.23.5/npm12.0.2. No browser errors or off-origin requests. Browser and fetch checks have30-second timeouts.

Three required mutations failed nonzero at the intended checks: all-path shell server and missing tool route both fail direct tool title; wrong Mermaid heading fails browser lazy-tool check after30seconds. Mutations used disposable script copies; source unchanged. npm ci/build succeeded. Package manifests/lockfile untouched. YAML parses and all action references are40-hex SHA pins. Test output retained in shared ci-1-6/codex-validation evidence; above outcomes are the portable inline receipt.

## Gate1.6.3

Added independent docker_image_job with the existing push/open-PR condition, contents:read, pinned actions/runner and30-minute limit. Docker build/run failure fails its step; health waiting fails after36 five-second checks or unhealthy state with container logs. Smoke nonzero fails its step. Unconditional final step logs/removes the container even after a prior failure. No needs dependency gates deployment. Browser tooling is playwright1.64.1 (version verified in registry), installed without saving manifests/lock. Existing Azure inputs/triggers/conditions/verify content preserved. README adds one sentence;1.0 review carries explicitly pending hosted acceptance.

## Gate1.6.4 — local closeout

648/648 tests across66files pass underNode22.23.5/npm12.0.2; build passes and emits27prerendered routes. Independent whole-branch Codex review of24d6f18/f97b6d4/7ec126a foundno blockingissues, includingfailurepropagation,cleanup,toolinstall,lazyroute/networkchecks andscope. Gitdiffwhitespace/YAML/pinchecks pass;protected package/Docker/nginx filesunchanged. No source edits followed review; thisgatechangesonly executionstatus/worklog. Final-commit clean-checkout receipts are recorded by the coordinator in the shared execution evidence after thiscloseoutcommit.

No operatorproductdecision wasneeded; Don's executorclarification is recorded. NativeCodex model/usage unavailable; precedingKilo failuresremainseparate. No Docker daemonaccessattempted,hostedCI orproductionacceptanceclaimed. D1/W1-W3 stayopen untilhostedproof. No push/PR/merge. Local review ready.

### Proposed PR

Title: CI: pin actions and smoke-test the Docker image

Pin checkout/setup-node/Azuredeploy and theUbuntu runner to the reviewedversions whilepreservingdeployment inputs,triggers andverification. AddanindependentDockerjob thatbuilds,starts,waitsforhealth andchecks prerenderedroutes,SPA404 andMermaid lazyloading inChromium, withautomaticcleanup.

Validation:648tests,build,localbrowserchecks andthreefailingmutations; unchangedDocker/nginx/packagefiles. HostedDocker execution andpreview/main/cleanupverification remainPR/postmergeacceptance.

Closes #22
