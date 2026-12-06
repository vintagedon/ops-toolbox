---
title: "1.1 Sentinel workspace"
description: "A scalable workspace shell, useful home page, and coherent accessible themes"
date: "2026-11-14"
version: "0.6"
status: "locally-qualified"
tags:
  - type: specification
  - domain: design-system
---

# 1.1 Sentinel workspace

v0.1 (GPT, 2026-11-14). v0.2 (Claude, 2026-11-15, triad review): raw palette
clearing in gate 2, hero image and social card in scope, runs after spec 1.2.
v0.3 (Claude, 2026-11-15, `recwmHfFnLprerWSF`): theme menu Light, Ember, Sea and
System with Sea as the default; Slate and plain Dark leave the menu; the Sentinel
pin moves to the merge of Sentinel spec 09, which adds Ember and Sea. Not yet
dispatchable: it waits on Sentinel spec 09 and still needs the scope, validation
and closeout sections that specs 1.0 and 1.2 carry.
v0.4 (Claude, 2026-11-22, batch approval `recqF2TzzUDjAc4su`): home and navigation
layout from Don's console mock (layout only; the palette is unchanged), a command
line as the search, and a page per category. Still waits on Sentinel spec 09 and its
amendment 09a; the dispatch-ready sections come with hardening at dispatch.
v0.5 (2026-12-05, approved release-package hardening): fixes execution boundaries,
shared interfaces, bounded qualification and closeout. Accepted design is unchanged;
implementation still waits for the merged Sentinel prerequisite below.
v0.6 (2026-12-05, cross-model clarification): makes the shared registry selection,
self-contained test fixtures and legacy System migration explicit; scope and the
Sentinel prerequisite remain unchanged.

**Task 1.1 (#29, dispatched 2026-12-05).** Gates 1.1.1–1.1.4; one local commit and
worklog checkpoint per gate. Read the [release package contract](release-package-contract.md)
before dispatch. Final feature integration order is **1.1 → 1.4 → 1.3**. Independent
pure-module preparation in the later lanes may proceed; integration of their
registry, routes and generated output waits for this shell. The integration owner
resolves shared-file changes; this spec does not grant other lanes concurrent
ownership of its shell or registry semantics.

## Outcome

Give Ops Toolbox a persistent tool navigator and a spacious work area. Home becomes
a useful starting point: search, category/capability filters, and grouped tool
entries with concise descriptions. Avoid a large decorative hero or a dashboard
of invented statistics. Existing URLs and all tools continue to work.

## Design and data contract

Use the Sentinel baseline at the merge commit of Sentinel PR #9 on
`vintagedon/sentinel-website-framework` `main`, which carries spec 09 (Ember and Sea
palettes) and its amendment 09a on one branch; record its full SHA at dispatch. Its parent baseline is `a5e64fd4ab61a16fbacf414dd9a2740d8bddca2a`
(the merge of PR #6 on 2026-11-10). This spec does not dispatch until PR #9
merges. At hardening, PR #9 is still unmerged at head `9a5f3e4`; that head is
reference evidence, not the accepted baseline. At dispatch, record the verified
full merge SHA and any other Sentinel commits merged after PR #9; do not adopt them.
Read its design contract, implementation guide and shared tokens; carry attribution
and license with copied material. Do not import the unmerged schema explorer or
home widget grid. Keep React/Vite; use local React adapters where needed.

Registry data remains canonical for routes, navigation, search and capability
labels, with no React or component imports in the registry. Retain every existing
ID, path and category, `processingMode: local|remote|hybrid`, boolean
`offlineCapable`, and status. Local-only is exactly
`processingMode === 'local' && offlineCapable === true`, also the airgap admission
rule in 1.4. It must not imply that hiding remote tools blocks network requests.
Separate processing location from the ability to operate disconnected. Put composed
filters and category route derivation in pure `src/lib/toolFilters.js`, accepting
registry entries as input so 1.4 can pass its admitted entries. Retain existing
registry helper exports for compatibility. This unit owns semantics; 1.4 owns
edition-specific entry selection, builds, exports and DNS integration. All discovery
surfaces, including navigation, search, home, category pages and NotFound
suggestions, consume one build-selectable registry seam. 1.4 selects it through
registry-module replacement/aliasing in its allowed Vite/App paths; do not add
full-list imports that bypass that selection.

Desktop: left navigator plus main content, together spanning about 90% of the
viewport width on large screens, with the index filling the main area beside the
navigator. Mobile: accessible collapsible navigation with focus
return, Escape handling and visible selected route. Search and category filters
combine with local-only; show a clear empty state and reset. Do not persist tool
inputs. Favorites and recent tools are deferred; avoid accounts and cross-device
state in this spec.

**Theme menu (decided 2026-11-15, `recwmHfFnLprerWSF`).** Light, Ember, Sea and
System, with Sea as the default. Light uses Sentinel's Light; Ember and Sea use the
palettes Sentinel spec 09 adds, with values taken from Sentinel's tokens, not
copied. System resolves an OS dark preference to Ember and a light preference to
Light. High-Contrast Slate and plain Dark leave the menu, and Moss stays out of it.
Keep density and font controls. Keep `ops-theme-preference` and migrate stored
values explicitly, without a flash: `dark` and `slate` become `ember`; `light` and
`system` stay; valid `ember` and `sea` preferences also survive reload; anything
else, including missing or unreadable storage, falls back to Sea. Persist the
literal `system` preference so it remains distinguishable from the missing-value
Sea default. Legacy System selections removed the key and cannot be distinguished
from a fresh visit; those absent values therefore become Sea. Only a stored literal
`system` is preserved as System. The pre-paint bootstrap and hook must agree,
including storage failure.
`data-theme` keeps driving Ops styles with the values `light`, `ember` and `sea`; mirror the resolved palette
to `data-sentinel-theme`. Never add `.dark`.

**Accessibility guarantee.** AGENTS.md names High-Contrast Slate "the
accessibility guarantee". With Slate gone, the guarantee becomes: every palette in
the menu meets WCAG 2.2 AA on its rendered pairs (Sentinel contract section 11), and
the app stays operable under the operating system's forced-colors mode. Update
AGENTS.md (the Stack line and the `data-theme` constraint, lines 12 and 56 at
`75ba911`; the Tailwind `slate-*` prohibition and the archived-spec history keep
their wording) and `docs/design/contrast-standard.md` to say so.

## Home and navigation layout (decided 2026-11-22)

Reference: [console layout mock](../design/references/console-layout-mock-2026-11-22.png),
specimen 01 from Don's z.ai builder session. Adopt its layout, not its palette or
its content.

- **Title band.** One compact line of purpose and a stats line computed from the
  registry at build time: tools in total and tools that run locally. No
  hand-maintained numbers. Do not claim zero network calls; that stops being true
  when spec 1.4 adds DNS Lookup.
- **Command line.** The terminal-style box is the search field. `/` focuses it from
  anywhere outside a text input; typing filters the index live on name, description
  and category; Enter opens the top match; Escape clears it and keeps focus. It
  combines with the category and local-only filters, and an empty result offers a
  reset.
- **Index.** One table grouped by category: number, name, category and description
  per row, with each row a real link to its tool. Each group header shows its count
  and links to that category's page.
- **Category pages.** `/category/<slug>` for every registry category (Data,
  Developer, Networking and Security at `820bc6d`), generated from the registry,
  prerendered and listed in the sitemap. Each shows the index filtered to that
  category, with the command line scoped to it.
- **Navigator.** Categories and their tools, with the current page marked.
- **Width.** Navigator and main area together span about 90% of the viewport on
  wide screens, per the design contract above, and the index fills the main area;
  paragraphs keep a readable measure of about 70 characters.
- **Left out.** The manifesto, the "All systems nominal" status, the clock, the
  version string and the specimen switcher.

## Execution environment and dispatch

| Item | Required evidence / boundary |
|---|---|
| Checkout | Use a clean worktree of the approved integration base on `task/1-1-sentinel-workspace`; record host, absolute path, base SHA, issue and branch. The current `codex/december-release-package` worktree prepares this spec only. Primary deployment checkout stays unchanged. |
| Prerequisites | Spec 1.2 is already shipped. Verify Sentinel PR #9 is merged and pin its full merge SHA; verify spec 09 and amendment 09a are present there. A branch head or anticipated merge SHA is not sufficient. |
| Toolchain | Node 22 (at least 22.12.0) / npm 12.0.2 parity: `npx -y -p node@22 -p npm@12.0.2 -- <command>`. Record actual `node -v` and `npm -v`; host defaults do not prove parity. |
| Browser | Chromium against the production build on a loopback preview server. Record Playwright/browser versions and executable path. ML01a's existing Python Playwright environment at `/opt/agents/venv` and browser cache may be used when available; confirm compatibility before claiming checks. Never use the shared nginx/deployed site for local previews. |
| Network | Installation and read-only retrieval of the pinned Sentinel source/license are allowed. Browser qualification blocks and records requests outside the preview origin. No runtime CDN, font service, API or telemetry is introduced. |
| Parallel work | Repairs and CI use their own approved scopes. Integration owner resolves registry, `src/App.jsx`, prerender/meta scripts and lockfile conflicts. Requalify the resulting integration commit; do not overwrite another lane's edits. |

## Scope

### Modify / create

- `src/lib/toolRegistry.js`: metadata documentation and compatible helpers only;
  `src/lib/toolFilters.js` (new): composed filters and category route derivation.
- `src/App.jsx`, `src/components/ToolLayout.jsx`, `DirectoryGrid.jsx`,
  `SettingsFlyout.jsx`, `NotFound.jsx` (all under `src/components/`), plus new
  `src/components/WorkspaceNav.jsx`, `src/components/ToolSearch.jsx` and
  `src/pages/Category.jsx`: workspace, search and category navigation only.
- `src/hooks/useTheme.js`, `index.html` pre-paint/theme defaults,
  `src/styles/design-tokens.css`, `src/styles/accessibility.css`, `src/index.css`,
  `tailwind.config.js`: Sentinel adapters, semantic tokens, forced-colors and
  workspace layout. Add `src/styles/sentinel-tokens.css` and an adjacent
  `src/styles/sentinel-attribution.md` if copying the pinned token material;
  preserve upstream attribution/license without relicensing the application.
- In `src/tools/`, semantic color substitutions only in `AsciiBanner.jsx`,
  `Base64Codec.jsx`, `BcryptHashVerifier.jsx`, `CidrExpander.jsx`, `CronParser.jsx`,
  `CsvToJson.jsx`, `JsonDiff.jsx`, `JsonYamlConverter.jsx`, `MarkdownPreviewer.jsx`,
  `PasswordGenerator.jsx`, `RegexTester.jsx`, `SqlFormatter.jsx`,
  `SshKeyGenerator.jsx`, `SubnetCalculator.jsx`, `UrlQueryEncoder.jsx`,
  `UserAgentDecoder.jsx`, `UuidGenerator.jsx` and
  `mermaid-renderer/MermaidRenderer.jsx`. `src/pages/About.jsx` permits the same
  substitutions and shipped shell/privacy wording. No tool behavior changes.
- `scripts/prerender.mjs`, `scripts/generate-meta.mjs`: registry-derived category
  routes, descriptions and counts; `scripts/generate_og_card.py` and
  `public/og.png`: current registry-derived count; `assets/directory-hero.png`:
  screenshot of the shipped home page, with matching README alt text.
- Focused tests: `tests/lib/toolRegistry.test.js`, `tests/lib/toolFilters.test.js`,
  `tests/hooks/useTheme.test.js`, `tests/components/{DirectoryGrid,SettingsFlyout,NotFound,WorkspaceNav,ToolSearch}.test.jsx`,
  `tests/pages/Category.test.jsx`, `tests/App.test.jsx`,
  `tests/migration/semanticColors.test.js`, `tests/build/categoryRoutes.test.js`.
  New test directories require an interior README. Existing tool tests may change
  only assertions tied to the semantic palette, never their business expectations.
- `README.md`, `docs/architecture.md`, `docs/apps/tool-reference.md`,
  `docs/design/contrast-standard.md`, and interior READMEs of changed directories:
  describe shipped behavior and added files. In `AGENTS.md`, only the **Project
  Identity / Stack** line and **Key Constraints / Theme via `data-theme`** bullet
  may change to Light/Ember/Sea/System and the replacement accessibility guarantee.
  Those two changes are explicitly approved; leave the raw `slate-*` prohibition,
  archived-spec history and every other AGENTS section unchanged.
- This spec (execution status/amendments),
  `work-logs/worklog-YYYY-MM-DD-sentinel-workspace.md`,
  `docs/specs/reviews/review-m1-1-sentinel-workspace.md`, and its interior README.

Paths above are relative to the repository root. New components may be kept in the
listed existing files instead; any additional production file requires a recorded
scope amendment by the integration owner before editing it.

### Do not touch

- `.github/workflows/`, deployment settings, `staticwebapp.config.json`, Docker
  files, dependencies, lockfile, `vite.config.js`, or test-runner configuration.
  No new workflow authority comes from this package; CI work belongs to its lane.
- Tool computations, exports, input persistence, wordlists, crypto, fonts or tool
  inventories. No DNS implementation, cloud subnet logic or edition build switch.
- Existing IDs/paths/categories, React 18, Vite 8, Tailwind 3, lazy tool imports,
  bundled typography, shared clipboard/debounce primitives and error boundaries.
- Accounts, favorites, recent tools, service workers, third-party scripts, upstream
  Sentinel changes, unmerged widgets, and a component-framework replacement.

## Gates and acceptance

Start each gate with focused failing tests for its new behavior; implement only
that gate's scope, run the stated checks, append evidence, then commit locally.
Mutation checks run in a disposable copy, must fail for the named reason, and must
be restored before qualification. A failed check is a stop, not an invitation to
retry until green or weaken the assertion.

Default unit tests use self-contained fixtures and require neither a prior `dist/`
build nor installed browsers. `tests/build/categoryRoutes.test.js` generates its
own temporary fixture output through the allowed build scripts. The separately
recorded production build and browser checks below qualify actual artifacts; do
not silently skip checks when their required output or browser is unavailable.

### Gate 1.1.1 — Data and route contract

Document the metadata contract and implement pure composed filters and category
route derivation before shell work. Preserve registry order for equal search
matches; search is case-insensitive across name, description and category. Category,
query and local-only conditions compose with AND; inputs are not mutated. Current
tools remain local. Remove fixed-count/all-local assertions that incorrectly treat
today's inventory as a permanent constraint; retain a baseline ID/path/category
fixture proving no existing tool disappears or moves.

- [x] `npm run test -- tests/lib/toolRegistry.test.js tests/lib/toolFilters.test.js`
  passes. Fixtures cover all six `processingMode`/`offlineCapable` combinations;
  only local/true passes local-only. Cover composed filters, empty/whitespace query,
  no matches, stable order and non-mutated input.
- [x] Category routes derive from the input entries, with unique nonempty slugs.
  Existing categories map to `/category/data`, `/category/developer`,
  `/category/networking` and `/category/security`; unknown categories render NotFound.
  Reject tool paths equal to `category` or starting `category/`, and colliding
  category slugs. Tests use fixtures without adding live tools.
- [x] Mutation M1: replace the local-only AND with OR; the six-case fixture fails.
  Mutation M2: admit a `category/networking` tool path; the collision test fails.
- [x] Record unchanged existing IDs/paths/categories and the public filter helper
  exports in the worklog for 1.4. No hard-coded UI tool totals remain in this gate's
  new contract; counts are derived from the supplied registry entries.

### Gate 1.1.2 — Theme adapter and semantic colors

Implement the approved Light/Ember/Sea/System menu, palette mapping and migration.
First replace raw palette classes with semantic tokens in the listed files. Keep
all density/font controls and the global accessibility baseline.

- [x] `npm run test -- tests/hooks/useTheme.test.js tests/components/SettingsFlyout.test.jsx tests/migration/semanticColors.test.js`
  passes. Cover missing/unknown/blocked storage, existing light/ember/sea/system,
  dark/slate migration, explicit System persistence, OS preference changes and
  reload. Both theme attributes agree before React mounts and after interaction;
  first paint uses the resolved background without a Dark/Slate flash.
- [x] `rg -n '(text|bg|border|ring)-(black|white)' src` has no matches (exit 1 is
  expected). The committed pattern test enforces the same absence.
- [x] For Light, Ember and Sea, record rendered text/background pairs at 4.5:1
  and controls/focus at 3:1, including secondary text and statuses. System is
  checked with both OS preferences. Keep visible keyboard focus, instant theme
  changes, reduced-motion suppression and bundled font requests.
- [x] Under `forced-colors: active`, inspect home, Text Transformer, Subnet
  Calculator and Password Generator: focus rings, control boundaries and status
  shapes remain distinguishable. Evidence includes screenshots and keyboard checks.
- [x] Mutation M3: restore `dark` as a resolved legacy preference; migration and
  pre-paint agreement tests fail. Restore the mutation before the gate commit.

### Gate 1.1.3 — Workspace, home and category pages

Implement the accepted layout above, preserving meaningful headings, skip navigation,
per-tool lazy imports, error boundaries and every existing standalone URL. New
category routes participate in prerendering, sitemap and descriptive metadata.

- [x] Run `npm run build`, then
  `npm run test -- tests/App.test.jsx tests/components tests/pages/Category.test.jsx tests/build/categoryRoutes.test.js`;
  both pass. Build checks compare generated category HTML and sitemap
  entries with registry-derived routes and assert route-specific titles/canonicals.
- [x] Search tests cover `/` from a noneditable target, Enter opening the first
  match, Enter with no matches doing nothing, Escape clearing while retaining
  focus, combined filters and reset. Shortcuts do not steal input from input,
  textarea, select, contenteditable or an IME composition. A category-page reset
  clears query/local-only but preserves its route's category scope.
- [x] Mobile navigation has a named toggle, selected-route indication, Escape
  dismissal and focus return; keyboard users can skip navigation, open a tool,
  use settings and return home. Route selection closes the mobile panel and leaves
  focus in a usable place. Test these interactions, not just component presence.
- [x] Fresh direct loads and client-side navigation both reach every category,
  every registered tool, home and About. A nonexistent category reaches NotFound.
  At 2560 px, navigator plus main area spans at least 85% of the viewport and the
  index fills the main area; prose stays approximately 70 characters wide.
- [x] Mutation M4: omit one category from prerender output; the build-output parity
  check fails. No screenshot-only check substitutes for this route proof.

### Gate 1.1.4 — Qualification and closeout

Include the independently reviewed 1.7 font repair before this final all-tools
action qualification. Its absence blocks this gate, not the earlier workspace
gates; do not inject test-only fonts to conceal a broken shipped tool.

- [x] From a clean checkout under the recorded parity toolchain, `npm ci`,
  `npm run test` and `npm run build` exit 0, with no unhandled test errors. Preserve
  already approved repairs; do not bypass a failing tool to qualify the shell.
- [x] Browser matrix: load every registered tool (25 at this baseline), home,
  About and every category at 320, 768, 1440 and 2560 px in Light, Ember and Sea.
  For each, verify visible heading, usable controls, selected route and no page
  overflow; wide data tables may scroll within a labelled region. At 1440 px also
  exercise System under both OS preferences and Mono/Comfortable across these
  pages. Check home and the three gate-2 representative tools at 200% zoom with
  keyboard navigation. Save the route/viewport/theme matrix and failures explicitly.
- [x] In a fresh browser context, block/log requests outside the local preview
  origin, exercise search/settings/navigation and one representative action in
  every tool. No external request, browser exception or unexpected console error
  is accepted. Font loading, reduced motion and forced-colors checks from gate 2
  remain valid for the final build.
- [x] Reshoot `assets/directory-hero.png`, update README alt text, derive the OG
  count from registry data in `scripts/generate_og_card.py`, regenerate
  `public/og.png`, and visually inspect both assets. Update architecture, tool
  reference and privacy wording only to describe shipped behavior; make no
  blanket zero-network promise that becomes false when 1.4 adds DNS.
- [x] Review the diff against the allowed files and two permitted AGENTS sections.
  The review document records the final base, Sentinel SHA/license, tests,
  mutations, screenshots, contrast results and any unresolved operator decision.

## Stop conditions and closeout

Stop implementation dispatch while Sentinel PR #9 is unmerged or the accepted
merge SHA cannot be verified. Stop the affected gate if pinned palette values do
not meet the declared contrast contract, if a necessary edit falls outside scope,
if qualification infrastructure cannot run the required checks, or if another
lane changes a shared interface without integration-owner reconciliation. Record
the evidence and precise remaining decision; unrelated approved lanes may continue.
Do not invent a replacement palette, adopt a later upstream commit, conceal a
browser/test failure, or turn a prerequisite into an assumed success.

At every gate append the base/commit SHA, exact commands and exit status, files
changed, decisions, mutation results and evidence paths to
`work-logs/worklog-YYYY-MM-DD-sentinel-workspace.md`. Seal it at local closeout;
prepare a PR body carrying `Closes #N` and the review/validation summary. Record
whether the result is blocked, locally qualified or accepted; those are distinct.
The local review artifact is `docs/specs/reviews/review-m1-1-sentinel-workspace.md`.

Follow the [package contract](release-package-contract.md) and AGENTS push posture:
one local commit per gate, operator review before any push; never push `main`,
mark ready or merge. Authorized publication uses a draft PR, and acceptance still
requires green CI and operator review. The release sequence requires the accepted
1.1 shell integrated on main before 1.4 integration, then 1.3. Preparing later pure
modules does not waive this order or the Sentinel prerequisite. Spec 1.2 shipped
first on the prior shell by the 2026-11-15 decision; this unit restyles it with the
other tools without altering its behavior.

## Execution closeout — December 5, 2026

Task #29 executed on `task/1-1-sentinel-workspace` from `6edf973`. Sentinel PR #9
merged as `f6fb656ca8cffb398063f757b658712763b9aa08` after Don accepted all five
palette questions. This supersedes historical prerequisite holds above; no later
Sentinel commits were adopted. All four gates are locally qualified, with 704
tests, clean build, browser qualification and independent review. See the
[review](reviews/review-m1-1-sentinel-workspace.md) and
[worklog](../../work-logs/worklog-2026-12-05-sentinel-workspace.md).
Publication or merge is not inferred from execution approval.
