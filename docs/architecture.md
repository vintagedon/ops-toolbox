<!--
---
title: "Architecture Overview"
description: "Technical architecture of the Ops Toolbox SPA"
author: "vintagedon"
date: "2026-06-25"
version: "1.1"
status: "Active"
tags:
  - type: reference
  - domain: shared
  - tech: [react, vite, tailwind, vitest]
  - audience: intermediate
related_documents:
  - "[Root README](../README.md)"
  - "[Tool Reference](apps/tool-reference.md)"
  - "[Tool Registry](../src/lib/toolRegistry.js)"
---
-->

# Architecture Overview

Technical architecture for the Ops Toolbox SPA. Covers the application structure, data flow, shared primitives, and testing strategy.

---

## 1. Purpose

Provide contributors and AI agents with a map of how the codebase fits together — where to find things, how tools are wired up, and what conventions to follow when adding or modifying tools.

---

## 2. Scope

- Application entry and routing
- Tool registry pattern
- Component and library separation
- Shared hooks and components
- Testing strategy and conventions

---

## 3. Audience

Contributors, maintainers, and AI coding assistants working on this repository. Assumes familiarity with React, Vite, and component-based architecture.

---

## 4. Application Structure

### Entry Flow

```
index.html → src/main.jsx → src/App.jsx → React Router v7
```

- **`main.jsx`** — Mounts `<App />` into the DOM with `StrictMode`; `App` owns `BrowserRouter`
- **`App.jsx`** — Defines all routes using the tool registry. Each tool is `React.lazy()` loaded via `virtual:tool-components`, generated only for selected registry entries
- **`ToolLayout.jsx`** — Shared workspace with sticky header, persistent `WorkspaceNav`, settings, skip link and footer. Renders child routes via `<Outlet />`

### Routing

Routes are generated from `toolRegistry` entries:

```
/                     → DirectoryGrid (home page)
/category/:slug       → Category (registry-scoped index)
/about                → About
/<tool.path>          → React.lazy(() => import(tool component))
*                     → NotFound (404)
```

The catch-all `*` route renders inside `ToolLayout`, preserving the header/footer chrome on 404 pages. Excluded tool paths use `EditionUnavailable`; they carry neutral path metadata but never import the excluded component.

---

## 5. Tool Registry

`src/lib/toolRegistry.js` is the **single source of truth** for all tool metadata. It's a data-only module (no React imports) so it can be consumed from anywhere: routing, navigation, grouped index, category pages, badges, tests and documentation. All discovery imports this build-selectable registry seam; edition selection must not be bypassed.

### Schema

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier, used as component map key |
| `name` | string | Display name |
| `description` | string | One-line description |
| `path` | string | URL path segment (no leading slash) |
| `category` | string | Grouping: Networking, Security, Data, Developer |
| `componentPath` | string | Relative import path from src/ |
| `processingMode` | string | `local`, `remote`, or `hybrid` |
| `offlineCapable` | boolean | Whether the tool works without network |
| `status` | string | `stable`, `beta`, or `experimental` |

### Discovery contract

`toolFilters.js` accepts selected entries explicitly. `filterTools` AND-composes
query/category/local-only while preserving registry order. `isLocalOnly` requires
local processing AND offline capability. `validateToolEntries` rejects malformed
capabilities and reserved/colliding category routes. `getCategoryRoutes` returns
ordered `{category, slug, path}` objects. `prerender` and `generateMeta` accept
fixture entries/output directories, so unit tests need no prior build.

### Theme adapter

`sentinel-tokens.css` is copied unchanged from accepted Sentinel merge
`f6fb656ca8cffb398063f757b658712763b9aa08`; attribution/license sits beside it.
`design-tokens.css` maps Ops roles to those tokens. Both pre-paint bootstrap and
`useTheme` migrate legacy preferences, default to Sea, and mirror the resolved
palette to `data-theme` and `data-sentinel-theme`. System is persisted literally.
See the contrast standard for surface selection and status foreground aliases.

### Query Helpers

- `getCategories()` — unique categories in display order
- `getToolsByCategory(category)` — filter by category
- `getToolByPath(path)` — find by URL path
- `getToolCount()` — total count
- `getRemoteTools()` — tools needing network
- `getToolsByStatus(status)` — filter by stability

---

## 6. Separation of Concerns

### `src/lib/` — Pure Functions

Most business logic has zero React dependencies and exports pure transformations. `dnsLookup.js` validates and normalizes DNS data; `dnsClient.js` is the explicit side-effect boundary for the fixed Cloudflare provider and request lifecycle. Keep that adapter separate from pure logic. This separation enables:

- Fast unit tests (no DOM rendering)
- Reuse across components
- Clear API boundaries

Examples: `subnet.js` (CIDR math), `password.js` (crypto generation), `epochUtils.js` (date conversion).

### `src/tools/` — Tool Components

One React component per tool. Each tool:

- Manages its own local state
- Imports pure logic from `src/lib/`
- Uses shared hooks (`useClipboard`, `useDebouncedValue`)
- Uses shared components (`CopyButton`, `ErrorBanner`, `ResultPanel`)

### `src/components/` — Shared UI

Reusable components used across multiple tools:

| Component | Purpose |
|-----------|---------|
| `CopyButton` | One-click clipboard copy with "Copied!" feedback |
| `ErrorBanner` | Inline error display with optional dismiss |
| `ResultPanel` | Read-only output panel with optional copy |
| `ToolLayout` | App shell with header, nav, footer |
| `ToolLibraryHero` | Home title, toolbox illustration and counts from the selected registry |
| `DirectoryGrid` | Category card library with task search, category and local-only filters |
| `ToolWorkbench` and `ToolPanel` | Tool heading and labelled input, configuration, result or preview panels |
| `WorkspaceNav` | Persistent sidebar with search, collapsible categories and mobile focus handling |
| `ToolSearch` | Slash, Enter and Escape discovery shortcuts |
| `Category` | Validates a registry category slug and scopes the index |
| `NotFound` | 404 page with random tool suggestions |

### `src/hooks/` — Custom Hooks

| Hook | Purpose |
|------|---------|
| `useClipboard(resetMs)` | Async clipboard write with auto-reset boolean |
| `useDebouncedValue(value, delayMs)` | Debounce any value with configurable delay |

---

## 7. Shared Primitives Pattern

Tools previously had hand-rolled clipboard and debounce logic (each with `setTimeout` + state management). The v3.1 migration standardized these into shared primitives:

**Clipboard** — Two migration paths:
- **Path A (CopyButton):** Drop-in `<CopyButton text={value} />` when a standalone copy button fits
- **Path B (useClipboard):** `const { copy, copied } = useClipboard()` when the button needs custom styling or multiple copy targets exist

**Debounce** — Replace manual `debounceRef.current = setTimeout(...)` with `useDebouncedValue(input, delayMs)`. The hook returns the debounced value; a `useEffect` on the debounced value handles the computation.

---

## 8. Testing Strategy

### Framework

- **Vitest** — Test runner (globals mode, jsdom environment)
- **@testing-library/react** — Component testing
- **@testing-library/jest-dom** — DOM matchers

### Test Organization

```
tests/
├── lib/              # Pure function tests (fast, no DOM)
├── tools/            # Tool component tests
├── components/       # Shared component tests
├── hooks/            # Custom hook tests (renderHook)
└── migration/        # Pattern absence tests (no banned patterns)
```

### Conventions

- Pure logic tests: import function, assert output. No mocking needed.
- Component tests: render with `@testing-library/react`, query by role/text, simulate user events.
- Hook tests: `renderHook` with `act()` for state changes, `vi.useFakeTimers()` for timing.
- Pattern absence tests: scan source files with regex to ensure banned patterns (hand-rolled clipboard, manual debounce) don't recur.

### Running

```bash
npm run test          # Single run
npm run test:watch    # Watch mode
```

---

## 9. Build and Deploy

### Build Pipeline

`scripts/build-editions.mjs` orchestrates each artifact:

```
selectEdition → Vite registry/lazy graph → prerender + discovery → social card
             → notices + serving files → manifest/checksums → verify → replace output
```

- `npm run build:full` selects all 26 entries into `dist/full`.
- `npm run build:airgap` admits `processingMode === 'local' && offlineCapable === true`, currently 25 entries, into `dist/airgap`.
- `npm run build` retains the full compatibility layout at root `dist/` for existing deployment jobs. Run it in a separate clean checkout; it refuses existing edition subdirectories.

`vite.config.js` substitutes the canonical registry data, retains its query helpers,
and generates `virtual:tool-components` and `virtual:edition`. DNS component and
adapter code are absent from the airgap compilation graph, rather than hidden by a
runtime flag. `module-inventory.json` records emitted chunks plus compilation inputs
(including extracted CSS/fonts), using repository-relative identifiers.

The selected entries drive routes, category pages, sitemap, llms index, counts and
social-card inputs. Python 3 and Pillow generate the card; Node/npm and GNU tar are
build/package prerequisites, not runtime requirements. Every artifact carries
license notices, local serving instructions, source/lockfile/toolchain provenance
and checksums. The manifest excludes itself and `SHA256SUMS` from its payload list;
`SHA256SUMS` includes the manifest but not itself. Archive hashes are separate.

Builds stage independently and replace only the selected output after verification.
Git revision, dirty state and lockfile hash are rechecked before replacement;
a changed source state aborts. Docker has no `.git` and uses explicit source
assertions. Default `unknown/true` is visibly unverified and cannot be packaged.
See [Release editions](releases/editions.md) for exact commands and limitations.

Static checks validate inventory, discovery, files and known request mechanisms.
They do not replace browser qualification with denied/logged external requests.
The repaired Markdown/Mermaid renderers passed those checks in the clean archive
and image candidates identified in the release documentation. That qualification
is local and does not imply a published or deployed release.

### Renderer resource admission

Markdown uses a private DOMPurify instance and an inert template so resource
attributes are removed before anything enters the preview. It does not alter
Mermaid's sanitizer or global browser APIs.

Mermaid's resource policy is pinned to the installed 12.3.0 parser. It reads the
actual parsed graph, labels, styles and configuration before rendering; it does
not reconstruct metadata syntax with a second lexer. The internal parsed-database
adapter validates required shapes and fails closed if the dependency version or
API changes. Dependency upgrades must review this adapter and rerun the built
browser suite, not simply update the version constant. Configuration, admission
and rendering are serialized for the Mermaid singleton to protect its mutable
parser state. Source generations guard stale results and exports.

`npm run test:editions` is opt-in; [its prerequisites and commands](../tests/editions/README.md)
are separate from the default self-contained unit suite. It verifies actual served
artifact bytes, routes, representative actions and renderer resource probes.

### Fonts

Inter and JetBrains Mono are bundled, not fetched. They are imported in `src/main.jsx` and register as `'Inter Variable'` / `'JetBrains Mono Variable'`, which lead the `--font-family-sans` / `--font-family-mono` token stack. The build emits the woff2 files directly, so typography needs no external font service. Hosting-layer injections are separate from the application bundle.

### Deployment

- **Primary:** Azure Static Web Apps via GitHub Actions (push to `main`)
- **Self-host:** Edition-selected multi-stage Docker image; default Compose is a full development smoke image with unknown/dirty source provenance.
- **Manual:** Serve the selected `dist/full` or `dist/airgap` payload from a local HTTP server, retaining SPA deep-link handling. Direct `file://` use is unsupported. Qualification is required before claiming offline support.

The nginx runtime serves files without external requests. Browsers execute the
application independently: full DNS contacts Cloudflare only on submission, and
container no-egress does not establish browser no-egress. The local-only filter
is a capability filter, not network enforcement.

### SPA Routing and Static-Asset Serving

Both serving tiers are configured so discoverability files and the social card are served as themselves rather than the SPA shell:

- **Azure:** `staticwebapp.config.json` lists per-route rewrites to the prerendered HTML, and `navigationFallback.exclude` carries `/*.txt`, `/*.xml`, `/*.png` (plus `*.svg`/`*.ico`) so the shell fallback never swallows `robots.txt`, `sitemap.xml`, or `og.png`.
- **nginx:** `docker/nginx.conf` serves prerendered route HTML first and falls back to the SPA shell for unknown paths; a static-file location matches `png|ico|svg|webmanifest|txt|webp|xml` and serves those directly with `try_files $uri =404`.

---

## 10. References

| Resource | Description |
|----------|-------------|
| [Tool Registry](../src/lib/toolRegistry.js) | Canonical tool metadata |
| [Tool Reference](apps/tool-reference.md) | Per-tool documentation |
| [React Router v7](https://reactrouter.com/) | Client-side routing |
| [Vitest](https://vitest.dev/) | Test framework |
| [Tailwind CSS v3](https://v3.tailwindcss.com/) | Utility-first CSS |

---

## 11. Document Info

| | |
|---|---|
| Author | vintagedon |
| Created | 2026-03-16 |
| Updated | 2026-12-06 |
| Version | 1.1 |
