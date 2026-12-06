<!--
---
title: "Components"
description: "Shared React UI components used across Ops Toolbox tools"
author: "vintagedon"
date: "2026-03-16"
version: "1.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: shared
---
-->

# Components

Shared React UI components used across multiple tools. These eliminate duplicated clipboard, error, and output patterns.

---

## 1. Contents

| Component | Purpose | Props |
|-----------|---------|-------|
| `CopyButton.jsx` | One-click clipboard copy with "Copied!" feedback | `text`, `label`, `className` |
| `ErrorBanner.jsx` | Inline error display with optional dismiss | `message`, `onDismiss` |
| `ResultPanel.jsx` | Read-only output panel with optional copy button | `value`, `label`, `error`, `copyable`, `mono`, `className` |
| `ToolLayout.jsx` | App shell — sticky header, nav, footer, `<Outlet />` | — |
| `ToolLibraryHero.jsx` | Home title, toolbox illustration, counts and search entry point | `total`, `localCount`, `categoryCount`, `search` |
| `DirectoryGrid.jsx` | Category cards, composed filters and scoped category pages | `category`, `entries` |
| `ToolWorkbench.jsx` | Registry-backed tool header and shared labelled panels | `toolId`, `title`, `description` and panel `title`, `kind`, `flush` |
| `WorkspaceNav.jsx` | Searchable categories, collapsible tool links and mobile focus handling | — |
| `ToolSearch.jsx` | Command-style search and keyboard shortcuts | `query`, `onQueryChange`, `firstPath`, `autoFocus` |
| `NotFound.jsx` | 404 page with path display and random tool suggestions | — |

---

## 2. Related

| Document | Relationship |
|----------|--------------|
| [Source Root](../README.md) | Parent directory |
| [Hooks](../hooks/README.md) | useClipboard (used by CopyButton) |
| [Tests](../../tests/components/) | Component test suites |
