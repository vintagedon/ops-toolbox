---
title: "1.4 release editions — publication review"
description: "Qualified local artifacts, approved repairs, evidence and proposed publication"
date: "2026-12-05"
status: "publication approved; repairs locally qualified; hosted re-review pending"
tags:
  - type: reference
  - domain: architecture
---

# 1.4 release editions review

Full and airgap candidates are locally qualified from clean source
`fc110ff9ce42908c6a59ff1c83b79e05e2298b1c`. Full has 26 tools including explicit
Cloudflare DNS Lookup; airgap has 25 local/offline tools and excludes DNS code,
endpoint and discovery entries. Both retain 1.1's approved workspace and themes.
No 1.4 branch, PR, release artifact or image has been published or deployed.

1.1 is delivered: [PR30](https://github.com/vintagedon/ops-toolbox/pull/30) merged
`d55d422dddaac108e0b599097c9b03f6ba9c63bb`, with 189-file verification on both
production hosts and 31 pages / 25 tool actions. That is the integrated baseline, with
Sentinel pin `f6fb656ca8cffb398063f757b658712763b9aa08`.

## Evidence and source identity

The [worklog](../../../work-logs/worklog-2026-12-05-release-editions.md) records
startup, commits, failed intermediate checks, repairs and final qualification.
Durable local evidence is
`/opt/agents/repos/work-logs/evidence/2026-12-05-opstoolbox-release-editions/final-fc110ff/`.
`receipt.json` joins manifests, actual image IDs, export hashes, test/browser reports
and limits. `EVIDENCE-SHA256SUMS` covers the saved evidence files. The static archives
are in `artifacts/`; Docker exports are in `images/`.

All four artifacts record the same clean source above and lockfile SHA-256
`acf3b68010c5c8d51811e2bb15c033e035d59c8c496d8e70f6d4689266719fc4`.
Node22.23.5/npm12.0.2/Pillow 13.0.0 were used; host Python 3.14.4 and container
Python 3.14.10 are recorded in their respective manifests. Source identity in Docker
is explicitly asserted from the frozen clean checkout because .git is excluded.
Docs-only closeout commits after fc110ff are not the source embedded in these
artifacts. The clean pre-repair 9bbac6b and dirty development receipts do not qualify
the repaired artifacts.

| Artifact | SHA-256 of transfer bytes |
|---|---|
| full archive | `5ee9d12161b5348a14968c2588ef03e3b27ff44234c1568e8e14a2e9e0ff45ba` |
| full image | `fdb1df7126e168158978fa8b29ee85628f210b69e5dd99f28045de87aeea52a7` |
| airgap archive | `3bc50abb359929a6fada371376cee64111f09a05d8d948edb7e2916f6eadfe28` |
| airgap image | `e3fdb5d0cb84270c3f735506d99f700e9922216ad6cdf449969f7044dcbd64d7` |

The image IDs are separately recorded in the receipt and image inspection files;
image IDs and tar-file hashes are different identities. Restored images retained
their IDs and started with `--pull=never`. See [release instructions](../../releases/editions.md)
for checksum verification, local HTTP serving, offline save/load, source-based
version naming and rollback to retained verified artifacts.

## Qualification

- Clean npm ci and 1,020 tests / 80 files pass. Both build orders pass; selected stale
  output is removed and the other edition remains unchanged.
- A separate clean root-dist compatibility build passes deployment-manifest
  creation. Default/no-argument Docker and both qualified images each pass the
  unchanged five-check 1.6 smoke suite. All three containers become healthy.
- 113 browser checks pass on the extracted archive pair and 113 on restored images.
  Each run verifies every served/local payload hash first, then routes, selected
  actions, neutral excluded/unknown states and automatic-resource probes. There
  are zero unexpected external request attempts or page errors.
- All 25 local tool actions pass on the airgap archive. Three wordlists, bundled
  fonts, BOM/CRLF file import/download, six banner fonts/19 checks,36 Mermaid cases
  and four layout/theme SVG/PNG export combinations pass.
- Explicit real Cloudflare DNS succeeds; blocked DNS reports failure and local
  tools continue. Light/Ember/Sea at 320/1440 pass keyboard/focus, overflow,
  cancel/error, and completed-query copy/CSV checks. Both social cards were
  inspected for correct counts and edition-qualified privacy wording.
- Independent renderer review is clean. Independent final implementation/scope
  review at fc110ff is clean;54 focused build/edition/provenance tests pass.

## Approved repairs and remaining limits

**Renderer repair — approved and resolved.** Existing Markdown/Mermaid input could
load images automatically. Markdown now removes automatic resource loads with a
private sanitizer. Mermaid checks the actual parsed graph before live rendering,
serializes parser/render ownership, and prevents stale previews/exports. Ordinary
Markdown, explicit links, diagrams, styling, embedded raster images and exports
remain. The private parsed-data adapter is deliberately pinned to Mermaid 12.3.0;
a version/API change fails closed and needs review, tests and requalification.
No global browser/sanitizer patch or dependency change was added. Issue 31 remains
separate; no lifecycle-issue closure is claimed.

**CI prerequisite — approved and implemented.** The only workflow edit creates an
isolated Python environment and installs Pillow 13.0.0 before the existing build.
The exact local setup/card generation passed; hosted execution awaits publication.
The compose change corrects only its stale default-airgap comment.

**Default Docker provenance — explicit development mode.** No-argument images
record unknown/dirty/unverified source and cannot be packaged as release archives.
Qualified images use the actual clean-source assertion and recorded IDs/hashes.

**Hosting exception.** Existing public Cloudflare analytics injection remains
separate from these local artifacts. Neither zero-attempt local qualification nor
an Azure-origin result certifies an edge-injected public deployment. Keep that
exception explicit during production verification. No hosting setting was changed.

## Original proposed publication action (approved December 6)

Approve pushing `task/1-4-release-editions` to the existing Ops Toolbox repository
and opening a draft PR with `Closes #28`. Run hosted CI, preview verification and
Codex/Kilo reviews against the actual proposed head; resolve findings and rerun
relevant checks. Approval may additionally authorize marking ready and merging
only once those checks/reviews are clean, followed by production verification.
Merging triggers the existing full-edition deployment. The local airgap and image
exports remain review artifacts; public release uploads/image-registry publication
need an explicitly selected destination and artifact approval.

No 1.4 publication authority is inferred from the earlier 1.1 approval or these
renderer/CI approvals. Repository push posture reserves the operator review before
publishing. Local implementation/qualification are complete, so this is the final
publication decision rather than a request to authorize unfinished preparation.

## Handoff to 1.3

Retain `subnet-calculator` identity/category/local+offline metadata. Consume the
selected registry, virtual component map and edition manifest contract. Existing
planner pure preparation can be reconciled after 1.4 integrates; do not copy old
registry/App/build maps over the qualified edition layer. Rebuild both editions
and rerun the opt-in browser runner on archive and image pairs, meaningful planner
math/import/export cases, complete local actions, exclusions and hashes. Update
subnet UI selectors with substantive assertions; these receipts cannot certify a
later planner implementation. Detailed runnable commands are in
[edition browser qualification](../../../tests/editions/README.md) and
[release instructions](../../releases/editions.md).


## Publication review follow-up — December 6

The operator approved PR32 publication, readiness and conditional merge after clean
CI and reviews, followed by production verification, ML01a refresh and 1.3. That
approval supersedes the pending publication decision above. Kilo completed on
`c956f18` with six findings; its successful check status meant completion, not a
clean review. Merge remains held while this follow-up is verified and re-reviewed.

- **Markdown-image claim:** disproved for the pinned Mermaid 12.3.0. Its
  `markdownToHTML` uses `marked.lexer` and a separate renderer that returns
  `node.raw` for unsupported image tokens; it does not use `marked.parse` to turn
  those tokens into images. All three exact review examples (nested brackets,
  escaped brackets and references) rendered literal text in the built airgap
  browser, with zero image elements, resource attempts or page errors. The
  artifact browser runner now checks those cases for both editions, retaining
  compatibility rather than banning harmless literal text. The version pin and
  existing admission checks remain.
- **Archive paths and failed tar:** native path-relative containment covers
  Windows and POSIX. Archive/checksum construction is staged outside the payload;
  a failed tar leaves neither a partial release name nor damage to an existing
  archive/checksum. Failure injection exercises both fresh and existing output.
- **Markdown input case:** the reported final-output difference does not occur:
  DOMPurify removes data URIs from input elements in every case. Normalize the
  hook comparison and pin case parity without broadening the sanitizer policy.
- **Registry watch:** a real isolated Vite watch build reproduced the missed
  rebuild. All three virtual modules now watch the registry and resample its
  selected data at build start. The regression changes remote to local and back,
  then executes each built bundle to check data, lazy imports and exclusions.
- **Duplicate rendering:** one scheduler coordinates debounced source changes,
  immediate theme/layout changes and manual rendering. Source revisions preserve
  cancellation even when an edit returns to the same text; StrictMode restart,
  ELK readiness and manual/live transitions are regression cases.

Fresh qualification and review receipts will be appended before merge. Prior
`fc110ff` artifacts above remain historical proof of that source, not certification
of these follow-up changes. Public release uploads are still outside this action.


Follow-up local qualification is now complete at `aa3f62f`: 1,043 tests;
119 browser checks on fresh archives and 119 on restored images; all local-tool,
font/file-fidelity, Mermaid export and DNS checks pass. The worklog records exact
artifact hashes and durable evidence. Only fresh hosted CI/preview/reviews remain
before the already-approved conditional merge. The original fc110ff receipts above
are retained as history and superseded for current artifact qualification.


## Second publication review follow-up

Kilo's second review completed on 10ec4c2 with six new findings. Its current
report, not the green completion check, keeps the merge held. Three bounded
repairs are being qualified: retain an already completed Mermaid preview after a
quick edit-and-undo; resolve physical archive output ancestors before creating
staging; and report both the original archive error and a cleanup failure.

Two library claims are disproved against installed code and runtime evidence:
Mermaid 12.3.0 only loads explicitly registered icon packs and falls back to a
bundled question-mark SVG for `logos:mermaid`; the app registers no network icon
loaders. Its exact browser probe makes zero external/resource requests. The
both-edition artifact runner now pins that behavior. The installed ELK 1.0.2
export is a seven-entry descriptor array, not a registration function. Component
tests now use the actual installed array. No icon syntax ban, dependency change
or unrelated renderer restriction was added. Dev/watch behavior is being checked
with the actual running tools rather than inferred from isolated plugin hooks.


Second follow-up verification: 1,051 tests across 81 files pass. Independent
implementation review is clean; 72 focused checks and the final three real watch
modes pass. Normal Vite dev already refreshed; Vitest watch did not. A bounded
HMR-disabled registry restart hook fixes that actual gap. Fresh built-artifact
qualification and hosted re-review are still required before merge; earlier
receipts do not certify this follow-up source.

## Workspace integration and publication candidate

This candidate carries the approved workspace from PR #33 into both editions,
including the shared panels for full-edition DNS Lookup. The request disclosure
and explicit lookup action remain together. Airgap still omits DNS implementation.
Mermaid chart appearance was explicitly deferred to the roadmap and is separate
from the existing resource admission and render scheduling repairs.

The second review follow-up resolves the documented archive path/diagnostic,
Vitest watch and quick edit/undo defects. Browser and installed-dependency checks
disprove the reported Iconify network loader and ELK export claims. Earlier
receipts describe their own source revisions. This final head requires its own
clean qualification, CI and exact-head Codex/Kilo reviews before merge.

### Final publication follow-up

The review of `d83fb51` reported one Mermaid export warning and two
packaging suggestions. Four regression cases failed before the repairs.
Clipboard denial now reports a separate notice and uses the shared clipboard
hook. An unchanged, valid preview stays exportable and users can retry without
redrawing. No chart styling or resource-admission behavior changed.

The release-named archive is now published after its checksum. A blocked
sidecar does not replace or expose the archive. If the final archive rename
fails, the previous sidecar is restored or the new one removed. A failed
rollback preserves staging for recovery. Cleanup retries transient failures
and distinguishes an already-published pair from a failed publication.
Fresh hosted and built-artifact checks apply to this follow-up.

Kilo's next pass reported no warnings. Its two remaining suggestions were
exercised by fault injection. Both sidecar rollback paths now retry transient
rename locks, with no recursive removal at the destination. Persistent failure
reports that the new checksum remains, that the archive was not replaced, and
where the staged recovery files are. The test also checks the previous checksum
is retained when one existed.
