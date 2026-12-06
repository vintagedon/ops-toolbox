---
title: "Contrast Standard"
description: "Rendered contrast and forced-colors requirements for every Ops Toolbox palette"
author: "vintagedon"
date: "2026-12-05"
version: "2.0"
status: "Active"
tags:
  - type: reference
  - domain: accessibility
---

# Contrast Standard

Light, Ember and Sea all have the same accessibility floor. System selects Light
or Ember according to the operating system. There is no separate accessibility
palette: every rendered combination must meet WCAG 2.2 AA, and operating-system
forced colors must remain usable.

## Required measurements

| Rendered content | Minimum contrast |
| --- | --- |
| Ordinary text, secondary text, placeholders and status labels | 4.5:1 |
| Required control boundaries, graphical marks and visible focus | 3:1 |

Measure the actual foreground and composited background, including opacity,
hover and selected states. Palette-role checks alone cannot establish conformance.
USWDS luminance grades can guide choices; the WCAG relative-luminance ratio is
the acceptance measurement. Inactive controls have WCAG's disabled-control
exception; active control hover states do not.

## Sentinel consumer mapping

The unchanged [upstream tokens](../../src/styles/sentinel-tokens.css) are pinned to
Sentinel PR #9 merge `f6fb656ca8cffb398063f757b658712763b9aa08`.
[Attribution and the license](../../src/styles/sentinel-attribution.md) accompany
the copy. [Local aliases](../../src/styles/design-tokens.css) preserve the existing
Ops semantic utility API without changing Sentinel's 23 role values.

- The Sea canvas is reserved for primary-text navigation and titles. Body text,
  controls and tool results sit on `bg-surface` or `bg-elevated`. Sea secondary
  and muted text do not qualify on its canvas.
- Required control boundaries use `border-default`; `border-subtle` remains an
  upstream decorative role. Existing Ops `border-border-subtle` utilities map to
  the qualified default boundary because they are also used on input controls.
- Filled accent/status labels use `on-fill`; warning fills use `on-warning`.
- Standalone status text normally uses its Sentinel status role. Ember danger
  text uses `chart-5`, Ember information text uses `chart-1`, and Sea warning text
  uses `chart-3`. These are existing palette values selected for readable text;
  status fills keep their original roles. Direct Ember danger and Sea warning
  foregrounds do not satisfy the ordinary-text threshold on normal surfaces.
- Tinted error, success and warning panels use primary text, including nested
  status labels, with their colored boundary and semantic label/shape retained.
  Tinting a status color underneath the same foreground otherwise loses contrast.
- Status meaning must not rely on color alone. Preserve labels and distinct
  status shapes; provide visible selected-state semantics for controls.

## Qualification

The gate review records rendered pairs for all three palettes, System in both OS
schemes, forced-colors screenshots and keyboard checks. Test home, Text Transformer,
Subnet Calculator and Password Generator with focus rings and native controls;
qualify the final all-tool matrix separately. Verify reduced motion, instant theme
changes and readable content at 200% zoom. A passing automated check is evidence,
not a blanket conformance claim.

The [accessibility layer](../../src/styles/accessibility.css) supplies visible
focus, reduced-motion suppression, wrapping and safe-area padding. Forced colors
uses the operating system's Canvas/ButtonText/Highlight behavior, retains native
color adjustment, and adds boundaries/selected outlines where authored fills may
be suppressed.

## References

- Sentinel Design System, section 11, at the pinned commit above.
- WCAG 2.2 success criteria 1.4.3, 1.4.11 and 2.4.7.
