---
title: "Styles"
description: "Pinned Sentinel palettes and the Ops accessibility adapter"
date: "2026-12-05"
tags:
  - type: directory-readme
  - domain: design-system
---

# Styles

- `sentinel-tokens.css`: unchanged 23-role palettes from the accepted upstream merge.
- `sentinel-attribution.md`: exact source revision and retained MIT license.
- `design-tokens.css`: local surface/status aliases, bundled font families and motion.
- `accessibility.css`: focus, wrapping, reduced motion, safe areas and forced colors.

`../index.css` imports the palettes before the adapter and Tailwind. The accepted
menu is Light/Ember/Sea/System; the upstream file also retains reference palettes
that are not exposed in the Ops menu. Both root theme attributes use the resolved
Ops palette. See [contrast requirements](../../docs/design/contrast-standard.md).
