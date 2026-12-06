---
title: "Migration tests"
description: "Regression checks for shared primitives and semantic colors"
date: "2026-12-05"
tags:
  - type: directory-readme
  - domain: testing
---

# Migration tests

These source-pattern checks enforce repository constraints alongside behavioral
tests. `semanticColors.test.js` rejects fixed black/white Tailwind utilities, so
filled controls continue to use palette-specific foreground roles.
