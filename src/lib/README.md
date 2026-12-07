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

Utility modules with zero React dependencies. Computation modules transform inputs to outputs without DOM access. `dnsClient.js` is the explicitly approved connected exception: it requests Cloudflare only when called and owns cancellation for the DNS workspace. This separation keeps parsing tests independent of the network.

---

## 1. Contents

| Module | Purpose |
|--------|---------|
| `editionManifest.js` | Build-time full/airgap admission and neutral excluded-route descriptors using shared capability rules |
| `toolFilters.js` | Validated local-only admission, composed search and category route derivation for selected entries |
| `toolRegistry.js` | Canonical tool metadata and query helpers |
| `dnsLookup.js` | ASCII hostname validation, six DNS record types, text-only response normalization and CSV escaping |
| `dnsClient.js` | Explicit Cloudflare lookup with a ten-second timeout, cancellation and stale-result suppression; loaded only by the connected DNS workspace |
| `password.js` | Cryptographic password/passphrase generation (rejection sampling) with numeric padding bounded to 0–12 digits |
| `secretBatch.js` | CSV serialization for generated secret batches |
| `subnet.js` | Strict decimal IPv4 parsing, canonical CIDR math, subnet info and legacy tree helpers |
| `subnetProfiles.js` | Bundled dated generic/AWS/Azure/GCP-primary rules with separate private scope checks |
| `subnetPlan.js` | Bounded immutable plan actions, leaf accounting, structural validation and one-step undo |
| `subnetExports.js` | Atomic schema-v1 JSON loading and safe leaf CSV/self-contained SVG serialization |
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
| `markdownUtils.js` | Inert Markdown sanitization with a private purifier; removes automatic resource loads while retaining ordinary markup and explicit links |
| `mermaidSourcePolicy.js` | Pre-render resource admission using inert markup/CSS checks and the pinned Mermaid 12.3.0 parsed database; serialized rendering retains ordinary syntax |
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

## 2. DNS integration contract

Spec 1.4 integrates this contract with the full-only DNS route and build-selected
edition admission. `normalizeDnsQuery(domain, type)` accepts ASCII hostname labels
(including already encoded punycode), trims surrounding whitespace, lowercases,
and removes one optional trailing root dot. Labels are at most 63 characters;
normalized names are at most 253. URLs, IP literals, numeric-only names, wildcard
and underscore labels are rejected. Unicode conversion is not provided. Types
are A, AAAA, CNAME, MX, NS and TXT.

`lookupDns(domain, type, {signal})` performs one request to the fixed Cloudflare
endpoint. `createDnsLookupController()` adds ownership for a mounted workspace:
call `lookup` only on the explicit Look up action, `cancel` on user cancellation,
and `dispose` on unmount. Ignore a `null` result, which means that the request was
superseded or its owner was disposed. Creation itself never sends a request.

Outcomes distinguish `invalid-input`, `http-error`, `network-error`, `timeout`,
`cancelled`, `malformed-response`, `nxdomain`, `dns-error`, `empty` and `success`.
Completed DNS responses include the normalized query, provider, DNS response code,
text answer rows, truncation and DNSSEC flags. A DNS answer is not proof of
reachability or security. Render every answer field as text; never feed records
into HTML, Markdown or automatic links. `serializeDnsCsv` escapes CSV fields and
neutralizes spreadsheet formula prefixes; it performs no network operation.

The integrating UI must disclose the provider before lookup and keep the selected
completed response separate from pending input. Copy/export must use that
selected response, and never invoke lookup or export a stale/null result. The
adapter adds no app URL state, storage or logs; Cloudflare has its own documented
retention policy. See the [provider receipt and execution worklog](../../work-logs/worklog-2026-12-05-release-editions.md).
UI actions, rendering, exports and airgap exclusion are covered by component tests
and explicit built-artifact qualification; see tests/editions/README.md.

## 3. Related

| Document | Relationship |
|----------|--------------|
| [Source Root](../README.md) | Parent directory |
| [Tests](../../tests/lib/) | Unit tests for these modules |
| [Tool Reference](../../docs/apps/tool-reference.md) | How tools use these functions |

## Planner API

`createPlan(cidr, profile)` preserves the entered CIDR and exposes `normalized`
when its canonical spelling differs. Cloud creation rejects ranges outside one
RFC1918 block; size-invalid leaves may remain for repair. `inspectPlan(state)`
recomputes leaf errors and total/reserved/assignable counts. Invalid capacity is
`null`, never a deployability or utilization claim.

Provider prefix bounds and private containment are separate checks. The
[Azure FAQ](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq)
documents /2 through /29. The
[Google Cloud subnet guide](https://docs.cloud.google.com/vpc/docs/subnets)
documents /4 through /29 before other validations, recommends /8 as a practical
largest size, and reserves the first two and last two addresses of a primary IPv4
range. Within the planner, a cloud plan's root must also fit inside one RFC1918
block, so the broader provider-only prefix bounds are not valid private plans.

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

The planner checks `assertImportSize(file.size)` before reading the selected
file, decodes UTF-8 without replacing damaged bytes, and calls
`importPlanJSON(text, previousState)`. Text parsing checks the 2 MiB UTF-8
limit separately. Save uses compact JSON and the same byte budget so every
successful Save can be loaded again. Imports check canonical saved size before
replacing state. Metadata and normalized numbers may increase bytes, so an
oversized canonical document fails atomically even if the raw input fits.
If local notes make Save exceed 2 MiB, the planner shows an error asking the user
to shorten them. No notes are truncated and no unloadable file is downloaded.

The UI can save invalid plans as JSON. CSV, SVG and print are enabled only for
valid plans. CSV neutralizes formula prefixes behind whitespace or control
characters. SVG includes the full leaf ledger, notes and local styles without
resource loads. Print uses the same validity check and paginates the full leaf
table. The serializers do not read files or persist history. See
[edition qualification](../../tests/editions/README.md) for browser coverage.
