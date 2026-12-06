<!--
---
title: "Hooks"
description: "Custom React hooks for clipboard and debounce"
author: "vintagedon"
date: "2026-03-16"
version: "1.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: shared
---
-->

# Hooks

Custom React hooks shared across tool components. These replace hand-rolled clipboard and debounce patterns that were previously duplicated in each tool.

---

## 1. Contents

### `useClipboard(resetMs = 2000)`

Async clipboard write with auto-reset feedback.

```javascript
const { copy, copied } = useClipboard();
// await copy(text) — returns true on success and false on write failure
// copied — auto-resets to false after resetMs
```

### `useDebouncedValue(value, delayMs = 300)`

Debounce any value with configurable delay.

```javascript
const debouncedInput = useDebouncedValue(input, 200);
// debouncedInput updates delayMs after the last input change
```

---

## 2. Related

| Document | Relationship |
|----------|--------------|
| [Source Root](../README.md) | Parent directory |
| [CopyButton](../components/CopyButton.jsx) | Uses useClipboard internally |
| [Tests](../../tests/hooks/) | Hook test suites |

### `useTheme()`

Owns Light/Ember/Sea/System selection, with Sea as default. The hook and pre-paint
bootstrap migrate stored Dark/Slate to Ember and mirror the resolved theme into
`data-theme` and `data-sentinel-theme`. Literal System is persisted and tracks OS
changes; unavailable storage still permits session selection. `useDensity` and
`useFontFamily` retain independent density and bundled-font preferences.
