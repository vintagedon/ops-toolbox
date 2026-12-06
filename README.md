<!--
---
title: "Ops Toolbox"
description: "26 browser utilities for IT operations: full and airgap edition builds, self-hostable."
author: "VintageDon (https://github.com/vintagedon/)"
date: "2026-06-25"
version: "4.0"
status: "Active"
tags:
  - type: project-root
  - domain: utilities
  - tech: [react, vite, tailwind, vitest, docker, nginx]
---
-->

<div align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Ops Toolbox logo" />
  <h1>Ops Toolbox</h1>
  <p><strong>26 browser-based developer utilities for IT operations and platform engineering.</strong></p>
  <p>Paste your data, get your output, keep your privacy. 25 local tools process input in your browser; DNS Lookup sends an explicitly requested query to Cloudflare. Find tools by task, category or local-only capability.</p>

  <p>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" alt="React 18"></a>
    <a href="https://vitejs.dev"><img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8"></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3"></a>
    <a href="https://vitest.dev"><img src="https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white" alt="Vitest 4"></a>
    <img src="https://img.shields.io/badge/Processing-Browser--Based-3d8f8f" alt="Browser-Based">
    <img src="https://img.shields.io/badge/Self--Host-Docker-2496ED?logo=docker&logoColor=white" alt="Self-Host Docker">
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow" alt="License: MIT"></a>
  </p>

  <p>
    <a href="#-live">Live</a> ·
    <a href="#-key-features">Features</a> ·
    <a href="#-tools">Tools</a> ·
    <a href="#-run-locally">Run Locally</a> ·
    <a href="#-self-host-docker">Self-Host</a> ·
    <a href="#-architecture">Architecture</a> ·
    <a href="#-security-model">Security</a> ·
    <a href="https://github.com/radioastronomyio/ops-toolbox">GitHub</a>
  </p>

  <img src="assets/directory-hero.png" alt="Ops Toolbox in Sea with a toolbox illustration, searchable sidebar and tool library" width="840" />
</div>

---

## 🌐 Live

**[opstoolbox.dev](https://opstoolbox.dev/)** — hosted on Azure Static Web Apps.

Or run it yourself: locally for development, or in your own perimeter via the [Docker image](#-self-host-docker).

---

## ❓ Why This Exists

IT professionals reach for web utilities dozens of times a day: subnet math, JWT inspection, diagram rendering, password generation. The catch? Pasting customer network topologies, security tokens, or internal configurations into a third-party website creates compliance and data-sovereignty risk.

The full edition contains 26 tools: 25 declared local and offline capable, plus
DNS Lookup. Choosing **Look up** sends the entered domain and record type to
Cloudflare; opening the page or editing the form does not send a query.

The airgap build admits only tools declaring both local processing and offline
capability. The **local-only** filter is a discovery control, not a firewall.

**Release status:** full and airgap candidates from `fc110ff9ce42908c6a59ff1c83b79e05e2298b1c`
passed local archive and Docker qualification, including the repaired renderers.
They are not published releases. See [release evidence and instructions](docs/releases/editions.md).

- **A workspace that grows** — persistent navigation, task search and category pages.
- **Explicit capabilities** — local processing and offline support are separate declarations.
- **Deploy anywhere** — a static host, localhost or a self-hosted Docker instance.

---

## ✨ Key Features

| Feature | Detail |
|---------|--------|
| **26 focused tools** | Networking, security, data, and developer utilities — see the [Tools](#-tools) table. |
| **Local-only filter** | Shows tools declaring local processing and disconnected operation; combines with search and category. |
| **Explicit capabilities** | Processing mode and offline support are separate registry fields; tool inputs are not persisted by the workspace. |
| **Accessible by default** | `data-theme` theming (Light, Ember, Sea, System; Sea is the default), visible focus rings, `prefers-reduced-motion` support. |
| **Testable architecture** | Pure logic extracted into `src/lib/`, covered by Vitest and Testing Library. |
| **Code-split per tool** | Each tool is lazy-loaded with `React.lazy()` + `Suspense` — you only load what you open. |
| **Self-hostable** | A multi-stage Docker image serves the prerendered SPA from nginx; the default image is a development smoke build. |

---

## Workspace controls

Use `/` outside an editable field to focus search. On a tool page it focuses the
sidebar without navigating away. Enter opens the first match, and Escape clears
the search. Categories in the sidebar expand as needed. The library combines
search, category and local-only filters. Category-page reset keeps that category
selected. On mobile, Choose a tool opens the sidebar, and Escape returns focus
to the toggle.

Tool pages separate their inputs and results into labelled panels. Editors sit
side by side on wider screens. Tables that need more width use the full work area.

Display settings offer Light, Ember, Sea and System plus density and font choices.
System follows the OS (Ember for dark, Light for light). Stored Dark/Slate choices
migrate to Ember; missing or invalid preferences become Sea. All palettes use
qualified rendered contrast pairs, with OS forced-colors support.

---

## 🧰 Tools

The full edition has 26 tools; airgap selects the 25 declared local/offline tools.
Counts come from the canonical registry, not a separate release inventory.

### Networking (3)

| Tool | Description | Mode |
|------|-------------|------|
| Subnet Calculator | IPv4 CIDR arithmetic: network, broadcast, host range, mask, interactive tree splitting | Local |
| CIDR Expander | Expand a CIDR block into its full IP range with enumeration | Local |
| DNS Lookup | Query Cloudflare for A, AAAA, CNAME, MX, NS or TXT records on explicit submission | Remote; full only |

### Security (6)

| Tool | Description | Mode |
|------|-------------|------|
| JWT Decoder | Inspect JWT headers and payload claims without exposing secrets | Local |
| Password Generator | Cryptographically secure passwords and passphrases (Web Crypto API, rejection sampling) | Local |
| SSH Keypair Generator | Generate RSA SSH keypairs in-browser using node-forge | Local |
| X.509 Parser | Parse PEM certificates: subject, issuer, validity, key info, extensions | Local |
| File Hash Calculator | Compute MD5, SHA-1, SHA-256, SHA-512 digests for any file | Local |
| Bcrypt Verifier | Hash strings with bcrypt and verify passwords against stored hashes | Local |

### Data (6)

| Tool | Description | Mode |
|------|-------------|------|
| JSON ↔ YAML | Bidirectional conversion with real-time linting | Local |
| Base64 Codec | Encode and decode Base64 with UTF-8 and binary support | Local |
| JSON Diff | Side-by-side structural diff with color-coded changes | Local |
| CSV to JSON | Convert CSV files/text to JSON with delimiter auto-detection | Local |
| SQL Formatter | Pretty-print SQL with dialect support (PostgreSQL, MySQL, T-SQL, BigQuery) | Local |
| Text Transformer | Clean pasted text with ordered blank-line, trim, dedupe, sort, case and literal replace operations | Local |

### Developer (11)

| Tool | Description | Mode |
|------|-------------|------|
| Mermaid Renderer | Render mermaid diagrams with the ELK layout engine for superior network topologies | Local |
| URL Parser | Inspect URL components: protocol, host, path, query params, hash | Local |
| User-Agent Decoder | Parse UA strings into browser, OS, device, and engine components | Local |
| Chmod Calculator | Bidirectional Unix permission converter: octal ↔ symbolic ↔ checkboxes | Local |
| URL Encoder | Encode/decode URL components, parse URLs, build query strings | Local |
| Cron Parser | Translate cron expressions to human descriptions, preview next run times | Local |
| Regex Tester | Test patterns with live match highlighting and capture group display | Local |
| ASCII Banner | Generate terminal-style ASCII art banners with figlet fonts | Local |
| UUID Generator | Cryptographically secure UUID v4 and v7 with bulk and format options | Local |
| Unix Epoch | Convert timestamps to human dates and back, with a live counter | Local |
| Markdown Previewer | Live GFM Markdown editor with XSS-safe HTML preview via DOMPurify | Local |

---

## 🚀 Run Locally

```bash
git clone https://github.com/radioastronomyio/ops-toolbox.git
cd ops-toolbox
npm install --global npm@12.0.2  # Match CI and Docker (Node 22)
npm ci
npm run dev          # Dev server at http://localhost:5173
```

### Testing

```bash
npm run test         # Single run
npm run test:watch   # Watch mode
```

### Production builds

Build prerequisites: Node 22.12 or newer, npm 12.0.2, Python 3 with Pillow, Git,
and GNU tar for packaging. Python/Pillow generate edition-specific social cards;
they are not runtime dependencies. Install them in your build environment before
running these commands.

```bash
npm run build:full      # dist/full — 26 tools
npm run build:airgap    # dist/airgap — 25 admitted local tools
node scripts/verify-editions.mjs dist/full full
node scripts/verify-editions.mjs dist/airgap airgap
npm run package:edition -- dist/full artifacts
npm run package:edition -- dist/airgap artifacts
```

Packaging requires a clean source revision by default. Qualify each candidate
before publication; the recorded evidence applies only to its exact source and bytes. Each output includes
route HTML, bundled assets, discovery files, social card, provenance manifest,
checksums, license notices and serving instructions. Rebuilding one edition
preserves the other.

For the existing deployment path, use a **separate clean checkout**:

```bash
npm ci
npm run build          # compatibility full build at dist/
npm run preview        # preview this root-level output
```

Compatibility builds refuse to replace `dist/` if edition subdirectories exist.
Full build, archive transfer, image save/load and rollback procedures are in
[Release editions](docs/releases/editions.md).

---

## 🐳 Self-Host (Docker)

The multi-stage image includes the selected static payload and nginx. Default
`docker build` and Compose use `full` with explicitly unknown, dirty provenance;
these are development smoke images, not distributable release images.

```bash
docker compose up --build      # development smoke instance at localhost:8080
```

For an edition candidate from a clean, frozen checkout:

```bash
test -z "$(git status --porcelain --untracked-files=all)" || exit 1
OPS_RELEASE_SHA=$(git rev-parse HEAD)
docker build --build-arg OPS_EDITION=airgap \
  --build-arg OPS_SOURCE_SHA="$OPS_RELEASE_SHA" \
  --build-arg OPS_SOURCE_DIRTY=false \
  -t "ops-toolbox:airgap-$OPS_RELEASE_SHA" .
docker run --pull=never --rm -p 127.0.0.1:8080:80 "ops-toolbox:airgap-$OPS_RELEASE_SHA"
```

Use `OPS_EDITION=full` and a matching `full-` tag for the full image. Building needs
network access for dependencies and base images; running a transferred image does
not download application dependencies. The nginx server does not initiate external
requests, but the **browser** runs tools and can make requests. Container no-egress
is not proof of browser privacy or offline qualification. Full DNS requires access
to Cloudflare when requested. Qualified airgap candidates exclude DNS and pass
browser resource checks for the repaired Markdown and Mermaid renderers. See [Docker instructions](docker/README.md).

---

## 🏗 Architecture

Ops Toolbox is a React 18 SPA with code-split tool routes. Pure computation lives in `src/lib/` (testable without React), UI components in `src/tools/`, and shared primitives in `src/components/` and `src/hooks/`.

```
                    ┌─────────────┐
                    │  index.html │
                    │  + main.jsx │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │   App.jsx   │  React Router v7
                    │  (router)   │  lazy-loaded routes
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
       ┌──────▼──────┐ ┌──▼───┐ ┌──────▼──────┐
       │ ToolLayout   │ │ 404  │ │ Directory   │
       │ (nav/footer) │ │      │ │ Grid (home) │
       └──────┬──────┘ └──────┘ └─────────────┘
              │
    ┌─────────┼─────────┐
    │         │         │
┌───▼───┐ ┌──▼──┐ ┌───▼───┐
│Tool 1 │ │ ... │ │Tool 26│  React.lazy() per tool
└───┬───┘ └──┬──┘ └───┬───┘
    │        │        │
    └────────┼────────┘
             │
      ┌──────▼──────┐
      │   src/lib/   │  Pure functions (no React)
      │  (business   │  Tested with Vitest
      │   logic)     │
      └─────────────┘
```

### Key Architectural Decisions

| Decision | Implementation | Rationale |
|----------|---------------|-----------|
| Tool Registry | `src/lib/toolRegistry.js`, data-only module, no React imports | Single source of truth for routing, navigation, grouped index, categories, badges and search |
| Code Splitting | `React.lazy()` + `Suspense` per tool route | Only load the tool the user navigates to |
| Logic Extraction | Pure functions in `src/lib/`, components in `src/tools/` | Testable without rendering; lib tests are fast |
| Shared Primitives | `useClipboard`, `useDebouncedValue`, `CopyButton`, `ErrorBanner` | Eliminate hand-rolled clipboard/debounce across tools |
| Rejection Sampling | `src/lib/password.js` | Eliminate modulo bias in cryptographic random generation |
| Semantic Design Tokens | Pinned Sentinel roles with local semantic aliases; raw Tailwind palette disabled | Consistent theming across Light / Ember / Sea / System |
| Per-Route Prerender | `scripts/prerender.mjs` | Route-specific title + social cards for SEO and link unfurls, no server needed |

---

## 🔒 Security Model

**Data handling:** 25 tools declare local processing and offline capability.
Full-only DNS Lookup sends a domain and record type to Cloudflare only after
submission, omits credentials/referrers, and keeps no application query history.
The local-only filter selects `processingMode: local` plus `offlineCapable: true`;
it does not enforce a network boundary. The workspace does not persist tool inputs.
Fonts are bundled. Markdown strips automatic resource loads; Mermaid checks parsed
diagram resources before rendering. Embedded raster images and ordinary styling
remain supported. A local badge or successful build alone is not privacy proof;
qualify the actual served artifacts and preserve explicit navigation links.

**Trust model:** The application bundle adds no analytics or third-party runtime
scripts. Hosting layers can inject scripts independently; check the actual
served deployment or run the static build in your own perimeter. A public-host
analytics injection was observed during the December 5 closeout and is outside
this workspace change.

**Cryptography:** Password generation uses the Web Crypto API with rejection sampling to eliminate modulo bias. SSH key generation uses node-forge's RSA implementation. UUID generation is cryptographically secure. No secrets are transmitted or stored.

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## 🙏 Credits

Built by [VintageDon](https://github.com/vintagedon/). The live site is at [opstoolbox.dev](https://opstoolbox.dev/).

Built on the open-source work of:

- [Sentinel](https://github.com/vintagedon/sentinel-website-framework) — pinned Light, Ember and Sea palette roles; [source and license](src/styles/sentinel-attribution.md)

- [Mermaid.js](https://mermaid.js.org/) + [ELK.js](https://github.com/kieler/elkjs) — diagram rendering with superior layout
- [PapaParse](https://www.papaparse.com/) — CSV parsing
- [DOMPurify](https://github.com/cure53/DOMPurify) + [marked](https://marked.js.org/) — safe Markdown rendering
- [node-forge](https://github.com/digitalbazaar/forge) — SSH key generation
- [pkijs](https://github.com/PeculiarVentures/PKI.js) + [asn1js](https://github.com/PeculiarVentures/ASN1.js) — X.509 certificate parsing
- [sql-formatter](https://github.com/sql-formatter-org/sql-formatter), [cronstrue](https://github.com/bradymholt/cronstrue), [ua-parser-js](https://github.com/faisalman/ua-parser-js), [bcryptjs](https://github.com/dcodeIO/bcrypt.js)

---

<div align="center">

Part of the [donaldfountain.ai](https://donaldfountain.ai) network.

</div>

---

Last Updated: 2026-12-06 · Release edition preparation
