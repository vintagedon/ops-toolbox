---
title: "1.4 release editions — execution review"
description: "Local implementation evidence, qualification blockers and bounded decisions"
date: "2026-12-05"
status: "open; no publication authorized"
tags:
  - type: reference
  - domain: architecture
---

# 1.4 release editions review

The user authorized execution after 1.1 production verification. 1.1 merged through
[PR30](https://github.com/vintagedon/ops-toolbox/pull/30) as
`d55d422dddaac108e0b599097c9b03f6ba9c63bb`; production passed all 189-file checks on
both hosts, 31-page browser checks and all 25 meaningful tool actions. Existing
public Cloudflare injection and pre-existing Mermaid unmount issue31 are separate
recorded exceptions, not newly qualified release behavior.

1.4 gates1 and2 are complete locally (`cc09a63`, `67fa1f8`). Gate3 implementation
and preliminary evidence are available, but gates3–6 are not marked complete.
The [worklog](../../../work-logs/worklog-2026-12-05-release-editions.md) records
commands, exact receipts and pending clean-source qualification. Nothing for1.4
has been published or merged.

## R1 — Existing renderer requests block airgap qualification

Markdown image syntax and Mermaid image-node metadata each cause a browser request
to a URL supplied in pasted input. Interception aborted both probes before a
connection. Mermaid strict security prevents other unsafe behavior but does not
promise network isolation. A scratch CSP blocks transport while request events
still occur; that is not a passing zero-attempt test.

The specification excludes other tools' business logic and explicitly requires
stopping affected qualification for a separately owned repair. Proposed bounded
amendment: prevent automatic resource loads from Markdown and Mermaid input before
rendering; preserve ordinary text, diagrams and explicit navigation links wherever
safe; add hostile-resource and legitimate-output tests with real browser request
logs. The operator approved this bounded repair amendment during execution. The tested
Markdown patch may now be applied. Mermaid must preserve ordinary diagrams, styling
and exports; the broad-restriction prototype is rejected. Any necessary additional
feature restriction still requires review.
No change to the admission rule, DNS exception or zero-attempt acceptance is proposed.
The implemented Mermaid adapter uses the locked parser's actual graph data; its
version/API contract fails closed on drift. A serialized pipeline protects mutable
parser state, while source guards prevent stale previews/exports. Markdown uses
a private sanitizer. Independent source and browser review is clean; final clean
artifact qualification follows the source checkpoint.

## R2 — Hosted social-card build prerequisite

Edition-specific social cards use the existing Python generator and require Pillow.
Local and Docker builds have it; the existing hosted workflow does not explicitly
install it. Do not rely on unspecified runner packages. Proposed bounded workflow
change before publishing1.4: create a temporary Python virtual environment, install
`Pillow==13.0.0`, and add its bin directory to the job PATH before the existing build.
No trigger, credential, deployment, permission or publication changes are proposed.
The operator approved the exact isolated-environment prerequisite and compose
comment correction. The workflow step is now applied; hosted execution remains
pending publication approval.
The isolated setup and actual card generation were tested locally.

## R3 — Default Docker source identity

Existing1.6 smoke CI builds with no source arguments and excludes.git from context.
Default images explicitly record `{sha:null,dirty:true,unverified:true}`; packaging
rejects that mode, even with allow-dirty. Qualified candidate images require actual
source SHA and clean-state arguments from a frozen checkout. These assertions are
recorded as assertions because the container cannot validate a.git-free context.
This preserves smoke compatibility without falsely claiming a qualified release.

## R4 — Remaining qualification and publication

Required after renderer repair: clean checkout install/test/both edition builds;
separate compatibility build/deployment-manifest check; both build orders; archive
runtime; two actual image IDs and offline save/load; all airgap routes/actions with
zero external attempts; final full DNS/theme/export checks; final checksums and
scope review. Static archives already exist only as dirty development candidates.

Additional small documentation amendment: correct docker-compose.yml's stale
comment that calls the default build air-gapped. Its behavior stays unchanged.
The operator approved the bounded renderer and CI/comment amendments. This review
document does not authorize public artifact upload, 1.4 push/readiness/merge, or a
new deployment.

## Handoff to1.3

The selected registry, virtual lazy map and edition manifest are the integration
seam.1.3 must retain subnet-calculator's existing identity in both editions and rerun
exclusion, route parity, runtime and artifact hashes after replacing its internals.
Current receipts cannot certify a later planner implementation.
