<!--
---
title: "Library"
description: "Pure utility functions for Ops Toolbox tools"
author: "vintagedon"
date: "2026-03-16"
version: "1.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: utilities
---
-->

# Library

Pure utility functions with zero React dependencies. Each module exports functions that transform inputs to outputs — no state, no DOM, no side effects. This separation enables fast unit tests and clean reuse across tool components.

---

## 1. Contents

| Module | Purpose |
|--------|---------|
| `toolRegistry.js` | Canonical tool metadata and query helpers |
| `password.js` | Cryptographic password/passphrase generation (rejection sampling) with numeric padding bounded to 0–12 digits |
| `secretBatch.js` | CSV serialization for generated secret batches |
| `subnet.js` | Strict decimal IPv4 parsing, canonical CIDR math, subnet info and legacy tree helpers |
| `subnetProfiles.js` | Bundled dated generic/AWS/Azure/GCP-primary rules with separate private scope checks |
| `subnetPlan.js` | Bounded immutable plan actions, leaf accounting, structural validation and one-step undo |
| `subnetExports.js` | Atomic schema-v1 JSON loading and safe leaf CSV/self-contained SVG serialization (UI pending) |
| `epochUtils.js` | Unix epoch ↔ human date conversion with timezone support |
| `csvToJson.js` | CSV parsing wrapper (PapaParse) with delimiter detection |
| `url-parser.js` | URL component extraction via native URL API |
| `textTransform.js` | Ordered text pipeline, Unicode blank handling and line-ending metadata |
| `base64.js` | Base64 encode/decode with Unicode handling |
| `asciiBanner.js` | ASCII art generation via figlet |
| `bcryptUtils.js` | Bcrypt hash and verify (bcryptjs) |
| `chmod.js` | Unix permission conversion: octal ↔ symbolic ↔ bitmask |
| `cronUtils.js` | Cron expression parsing and human-readable description |
| `fileHash.js` | File hashing: MD5, SHA-1, SHA-256, SHA-512 |
| `jsonDiff.js` | JSON structural diff (jsondiffpatch) |
| `mac.js` | MAC address normalization and OUI extraction |
| `markdownUtils.js` | Markdown rendering with DOMPurify sanitization |
| `regexTester.js` | Regex matching with capture group extraction |
| `sqlFormat.js` | SQL formatting (sql-formatter) |
| `uuidUtils.js` | UUID v4 and v7 generation |
| `x509.js` | X.509 PEM certificate parsing (pkijs/asn1js) |
| `urlEncoder.js` | URL component encoding/decoding |
| `wordlist.js` | EFF short wordlist (1296 words) for passphrases |
| `wordlists.js` | Passphrase wordlist metadata, lazy loading, and the separator decodability (offer/withdraw) policy |
| `wordlist-eff-long.js` | Canonical EFF long wordlist (7776 words) |
| `wordlist-diceware.js` | Canonical original Diceware/Reinhold list (7776 entries) |

---

## 2. Related

| Document | Relationship |
|----------|--------------|
| [Source Root](../README.md) | Parent directory |
| [Tests](../../tests/lib/) | Unit tests for these modules |
| [Tool Reference](../../docs/apps/tool-reference.md) | How tools use these functions |

## Planner preparation API (UI integration pending)

`createPlan(cidr, profile)` preserves the entered CIDR and exposes `normalized`
when its canonical spelling differs. Cloud creation rejects ranges outside one
RFC1918 block; size-invalid leaves may remain for repair. `inspectPlan(state)`
recomputes leaf errors and total/reserved/assignable counts. Invalid capacity is
`null`, never a deployability or utilization claim.

`applyPlanAction(state, action)` returns `{ state, error, requiresConfirmation }`.
Actions are `split`, `join`, `profile`, `note`, `select`, `undo`, and `reset`.
Node actions use canonical CIDR `id`; `profile` uses `profile`; `note` uses `note`;
`reset` uses `cidr` and an optional `profile`. A join with descendant notes requires
`confirmed: true`; `confirmed: false` leaves the exact state unchanged. Split,
join and profile actions replace the single undo snapshot; note/selection actions
retain it. Undo restores the complete pre-action tree/profile/selection/input.
Reset and successful JSON load establish a fresh baseline.

JSON saves `schemaVersion: 1`, profile, rule revision/date, needsValidation and a
root hierarchy of `{ network, prefix, note, children }`. Children are null or an
ordered pair. Identity and counts are never taken from imported fields. Unknown
schema/profile/revision or structural errors return the previous state unchanged.
Known revisions are recalculated against current bundled rules; structurally
valid invalid-profile work is preserved with leaf errors.

Before reading any selected file, the future UI must call
`assertImportSize(file.size)` and surface an error if it fails; only then read the
file and call `importPlanJSON(text, previousState)`. Text parsing independently
checks the 2 MiB UTF-8 limit. Save uses compact JSON and the same byte budget:
every successful Save can be loaded again. Imports also check the canonical saved
size before replacing state, because adding metadata or normalizing number spelling
can increase bytes. A canonical document over the budget fails atomically with a
size error even if the raw input fits. Note edits themselves remain unrestricted;
if local notes make Save exceed 2 MiB, Save throws an explicit error asking the user
to shorten notes. The future UI must show that error; notes and current state remain
unchanged, with no truncation or unloadable download. No file-reading adapter, download UI, storage or
history is included in these pure modules. JSON Save preserves invalid plans;
CSV/SVG throw on invalid plans. The later print UI must use the same validity
check. CSV neutralizes formula prefixes behind whitespace/control characters;
SVG includes the full leaf ledger/notes and local styles, without resource loads.
Rendered portability, browser map and print acceptance remain later gates.
