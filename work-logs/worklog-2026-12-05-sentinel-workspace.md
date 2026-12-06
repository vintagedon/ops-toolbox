---
title: "1.1 Sentinel workspace execution"
date: "2026-12-05"
status: "locally-qualified"
tags:
  - type: worklog
  - domain: design-system
---

# Sentinel workspace — task #29

## Dispatch

Don: “Yes to all five. Approved, merge Sentinel and start 1.1.” (December 5,
2026, America/New_York). This authorizes implementation, with local gate commits;
Ops publication/merge remains a later operator decision.

- Issue: https://github.com/vintagedon/ops-toolbox/issues/29
- Host: ml01a; checkout: `/home/crainbramp/.codex/worktrees/ops-workspace/ops-toolbox`
- Branch: `task/1-1-sentinel-workspace`
- Ops base: `6edf9735de248606fe09b26c08db220af8228c65`, including font repair 1.7.
- Spec: v0.6; package contract v0.2. Worklog checkpoints are the execution ledger.
- Accepted Sentinel PR #9 merge: `f6fb656ca8cffb398063f757b658712763b9aa08`.
  Expected reviewed head: `a209faeb02a20907d9ec548440c5333798f11fba`.
  Acceptance: https://github.com/vintagedon/sentinel-website-framework/pull/9#issuecomment-7450368156
  supersedes historical pending ES-01–ES-05 rows. No later Sentinel source adopted.
- Parity PATH: `/home/crainbramp/.npm/_npx/473ac71a44ac062e/node_modules/.bin`;
  actual Node `v22.23.5`, npm `12.0.2`. `npm ci`: exit 0, lockfile unchanged.
- Evidence: `/opt/agents/scratch/tmp/ops-workspace-evidence/`.
- The primary checkout and the reviewed DNS/planner preparation stay untouched.

## Gate 1.1.1 — data and route contract

Base: dispatch SHA above. Implemented `filterTools(entries, options)`,
`isLocalOnly(tool)`, `validateToolEntries(entries)`, and
`getCategoryRoutes(entries)` in the pure `toolFilters.js` module. Options are
`query`, `category`, `localOnly`; route objects are `{category, slug, path}`.
Validation rejects malformed capabilities, duplicate identities/paths, reserved
category routes and empty/colliding category slugs. Existing registry helpers
remain compatible. All discovery must import the selected `toolRegistry.js` seam.
This helper API is the handoff to 1.4.

All baseline IDs, paths and categories are unchanged, pinned in a baseline fixture;
future additions are allowed. No live inventory or capability values changed.

Commands (parity PATH above):

- `npm run test -- tests/lib/toolRegistry.test.js tests/lib/toolFilters.test.js`
  before implementation: exit 1, new module absent (`gate1-red.log`).
- Same command after implementation: exit 0, 47/47 tests (`gate1-green.log`).
- Disposable-copy M1 changes local AND offline to OR: exit 1, exactly three
  capability cases and composed local-only test fail (`M1.log`).
- Disposable-copy M2 admits category subpaths: exit 1, both reserved subpath
  tests fail (`M2.log`). Production source was never mutated.

Changed: filter module/tests, registry metadata docs/baseline tests, library README,
spec dispatch issue pointer and this worklog. Gate locally verified; theme and
workspace qualification remain open.

## Gate 1.1.2 — theme adapter and semantic colors

Base: `3025580`. Exact Sentinel merge parents verified as baseline `a5e64fd` plus
reviewed `a209fae`; merge tree equals the reviewed tree. Pinned token SHA256:
`b33d3c58c3a1c25c1be737df421abef2e4f0f03ab75788a5e72ef04451c92896`.
The copied file is byte-identical; adjacent attribution includes upstream MIT
license. No later upstream source adopted.

Light/Ember/Sea/System implemented, Sea default, Dark/Slate migrate to Ember,
System persists literally and tracks OS changes. Pre-paint/bootstrap and hook
agree even with blocked storage. Both theme attributes are mirrored.
Settings supports arrow-key theme selection and Escape focus return.

Native Codex worker implemented the bounded theme files while root prepared
independent build/category tests and browser qualification. Completion commits
remain gate-ordered. The isolated gate2 snapshot contains only base3025580 plus
the37-file theme manifest, excluding all parallel workspace files.

Validation (parity toolchain):

- Focused theme/settings/semantic-color tests: initial19 failures; an extra
  System-transition regression failed before its fix; final24/24 pass.
- M3 disposable-copy legacy `dark` resolution: exactly3 migration tests fail.
- `rg -n '(text|bg|border|ring)-(black|white)' src`: exit1 (expected absence).
- Isolated theme-only `npm run build`: exit0,27routes.
- Chromium156.0.8078.4, executable recorded in `gate2-browser/matrix.json`;
  Playwright1.64.0-beta-1791568591000 using the existing ML01a installation.
- Theme-only browser32cases across representative home/TextTransformer/Subnet/
  Password, Light/Ember/Sea plus both System OS preferences, Mono/Comfortable
  and forced-colors/reduced-motion: pass, no exceptions or external requests.
- Rendered text pairs all>=4.5 after repairing the default input placeholder
  color (initialLight2.37/Sea1.73). Screenshots and keyboardfocus proof saved.
- Modeled control/focus/status matrix: minimum text4.6615:1, control3.4415:1.
  Status fills retain upstream values; qualified standalone text aliases use
  Ember chart5/chart1 and Sea chart3, with primary text on tinted panels.

Evidence: `theme/` tests, M3, pair calculations and owned-file manifest;
`gate2-isolated-build.log`; `gate2-browser/{matrix,contrast}.json` and screenshots.
The first browser color reader mishandled modern CSS `color(srgb)`; its invalid
results were retained, corrected by reading actual canvas pixel RGBA, and rerun.
Gate2 locally verified. Final combined workspace qualification remains open.

## Gate 1.1.3 — workspace and category pages

Base: `6c2d800`. Persistent grouped navigation, mobile toggle/dismissal/focus
return, skip link, full-width grouped tool index, scoped category routes and
AND-composed search/category/local-only filters are implemented. Slash outside
editable controls opens/focuses home discovery; Enter opens the first match;
Escape clears search without moving focus. Category reset preserves its scope.
Counts derive from selected registry entries. No tool inventory or business logic
changed. The generated category pages have individual title/canonical/social
metadata and sitemap/llms entries. Fixture generators require no prior dist.

Parallel preparation was bounded to new workspace components and category build
scripts after the data gate; theme files remained owned by the theme worker
until handoff. The theme completion commit preceded this completion commit.

Validation:

- Workspace tests first failed for missing components/filters; real App tests
  first failed for absent category/global-search routes. Build tests first failed
  because the prior scripts required dist at import; the fixture test explicitly
  uses Node environment for Node filesystem/URL APIs.
- `npm run build`: exit0,31routes (25tools,4categories,home,About).
- `npm run test -- tests/App.test.jsx tests/components tests/pages/Category.test.jsx tests/build/categoryRoutes.test.js`: exit0,59tests.
- M4 removes the first category from prerendering in a disposable copy: exactly
  two output-parity tests fail. Production source is unchanged by mutations.
- Browser372 route/theme/viewport cases pass: all31pages at320/768/1440/2560
  in Light/Ember/Sea. No page overflow, missing heading or selected-route failure;
  workspace spans90% at2560. Rendered text pairs at1440 pass.
- Additional74 cases pass: all31pages with System under each OS preference and
  Mono/Comfortable, plus forced-colors/reduced-motion on4representative pages in
  all3palettes.
- Real client navigation reaches all31routes. Search/editable-input protection,
  settings, mobile focus and unknown-category checks pass. Native Chromium200%
  zoom (innerWidth720/outerWidth1440/devicePixelRatio2) passes keyboard/reflow
  on home, TextTransformer, Subnet and Password; screenshots retained.
- Initial matrix exposed Regex pattern controls overflowing at320. Repaired via
  scoped workspace CSS, without tool behavior edits. Mobile table descriptions
  now flow beneath names. The long first matrix was interrupted before writing
  completion; replaced with persistent, incremental per-theme runs, each exit0.
- Interaction harness initially read route state before React completed navigation
  and used the wrong TextTransformer label. Corrected synchronization and label;
  assertions unchanged, then all9interaction groups pass.

Evidence: `gate3-build.log`, `gate3-focused-final.log`, `M4.log`,
`matrix-{light,ember,sea}/`, `matrix-extras/`, `interactions-corrected/`.
All25 representative tool actions also passed against the integrated build, with
zero console/browser errors or off-origin requests (`workspace-actions.json`).
Final clean-checkout qualification, assets and independent review remain gate4.

## Gate 1.1.4 — qualification and local closeout

Base `1b996ad`. Captured the Sea home at 1440×1000. The social-card generator
now reads registry counts and pinned Sea roles and renders bundled Inter through
Pillow/FreeType WOFF2. Initial generation exposed a wrong role name and the old
unavailable system Lato dependency; both were repaired. The final 1200×630 card
and home screenshot were visually inspected.

Independent whole-branch review found mobile Escape failed while focus stayed on
the toggle. Regression first: 1 failed / 2 passed. Handler moved to the enclosing
aside: 3 passed. Real Enter→Escape and route-focus checks pass on the rebuilt
artifact. Reviewer accepted the repair and final 70ch paragraph rule with no
remaining actionable findings. Final reviewed source snapshot:
`bf9c6c9b8236417445325a25efcbef6996f01554`.

From that clean disposable checkout, using recorded Node/npm parity:
`npm ci`, `npm run test`, `npm run build` all exit 0; 704 tests / 73 files;
31 routes / 189 files; `git status --porcelain` empty. Dependencies and lockfile
are unchanged. The complete 446-case matrix remains valid; after the final
paragraph-only CSS addition, 93 wide cases verify width, prose and routes.
Final clean-artifact checks: 25 tool actions and 9 interaction groups pass.
Native 200% Chromium zoom means 720 CSS pixels within a 1440-pixel window and
devicePixelRatio 2; it is not a CSS scaling simulation.

The browser harness originally asserted mobile route focus before React's focus
effect committed. It now waits for that event before the unchanged assertion;
`final-qualified-interactions-synced/` is the final passing evidence. Earlier
failed/interrupted runs are retained, not treated as acceptance.

Evidence: `clean-final-{ci,test,build}.log`, `clean-final-status.txt`,
`final-wide/`, `final-qualified-interactions-synced/`,
`final-qualified-actions.json`, and the earlier gate proofs. Durable copies and
SHA256SUMS are at the location in the review. Final closeout documents follow
qualification; a source manifest binds all runtime files to the clean candidate.

Sealed locally: four gate commits, no Ops push/PR/merge/deployment. Implementation
is complete; operator review/publication and hosted CI are next. Primary and
pure-preparation checkouts remain unchanged.

### Prepared PR text — not published

Title: feat: add Sentinel workspace and tool discovery

Ops Toolbox now has persistent navigation, a grouped searchable tool index and
category pages, giving the existing tools a workspace that can grow. Local-only
combines with search/category, and Light/Ember/Sea/System use the accepted Sentinel
source with explicit preference migration and accessible surface roles.

Existing tools and URLs are preserved. Keyboard search, mobile focus/dismissal,
wide layouts and generated category metadata are covered.

Validation: 704 tests and clean build; 446 browser matrix cases plus 93 final wide
checks; 25 tool actions; native 200% zoom; independent review clear after repairing
mobile toggle Escape. See the 1.1 review/worklog for pinned source, mutations,
contrast, screenshots and the unchanged public-host analytics exception.

Closes #29

## Publication addendum — explicit operator approval

Don approved publishing 1.1 and merging when CI/reviews are clean, verifying
production, then moving on to 1.4. This supersedes the local-only publication
hold above for 1.1. It does not authorize publishing/merging 1.4 or new workflows.

Pre-publication inspection reproduced a real CI contract failure: the unchanged
Docker smoke script expects the old home title, while approved prerender output
uses “Ops Toolbox — Tools for IT operations”. Root, as integration owner, records
a bounded publication amendment before editing: update only the smoke script's
HOME_TITLE expectation and align the source HTML title/social titles with the
already approved production title. No workflow, dependency or smoke coverage
change. The live HTTP/browser smoke itself is the failing-before/passing-after
regression proof. Evidence: `ops-1-1-publication/` beside prior durable evidence.

Publication repair proof: all five HTTP/browser smoke checks pass against a
loopback server that serves the prerendered route files and SPA fallback like
nginx. Vite preview was unsuitable for this specific check because its extensionless
route fallback serves the home shell; that serving-mode mismatch was not treated
as an application defect or used to weaken the direct-route assertion. Fresh
704-test suite and production build pass. Hosted Docker remains a required CI
check before merge. Existing local Docker29.10.1 is available through bounded
noninteractive sudo commands for later1.4 qualification; no daemon/settings change.

## Hosted review repairs — PR #30

Published head0fdb186 passed704tests,build,189preview-file verification and actual
Docker smoke; Codex review clean. Kilo's check reported success but its review
body requested changes (three warnings,five suggestions), so the merge was held.
Verified and repairing discovery name/description validation, filesystem-safe tool
paths, open-settings shortcut guard, medium-width table spans, singular metadata
copy, and CodeMirror highlighting/error distinction. The editor change is a bounded
semantic style correction using existing dependencies, preserving diagram behavior
and the approved contrast requirement. No dependency/workflow changes.

Text/keyboard regression proof:19new failures before fixes, then50focused passes;
fullsuite722/73passes. Realbrowser home/category/tool settings retain focus androute
on slash whileopen; Escape restores trigger andclosed-dialog shortcut works.
CSS/visual qualification follows before commit. Existing Mermaid async completion
race also reproduced on unchanged production6edf973; tracked separately as issue31,
not hidden by claiming the hosted interaction run was console-error-free. All25
preview toolactions themselves passed withzero externalrequests/errors.

CSS repairs verified: medium table gaps174/140/203px at640/800/1000px become0;
1024/1440remain0. CodeMirror reuses public oneDark token/style exports, replacing
only colors with semantic roles and preserving emphasis, with no new dependency.
All5 roles ×3 backgrounds ×3themes pass4.5:1 (minimum4.758); error/active fills
are distinct. Browser evidence: ops11-review-css. Productionbuild passes31routes.
