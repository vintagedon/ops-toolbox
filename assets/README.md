<!--
---
title: "Assets"
description: "Repository-owned images and static visual assets for ops-toolbox"
author: "VintageDon (https://github.com/vintagedon/)"
date: "2026-06-24"
version: "1.0"
status: "Active"
tags:
  - type: directory-readme
  - domain: assets
---
-->

# Assets

Repository-owned images and visual assets for ops-toolbox. This is the canonical home for graphics that ship with the repo (logo, banners, screenshots). Browser-served assets live under `public/`; this directory holds the source/repository copies.

---

## 1. Contents

```
assets/
├── logo.svg              # Flat toolbox app-icon (no text); source copy of public/logo.svg
├── directory-hero.png    # README hero — the Sea workspace (production build, 1440x1000)
├── og-banner.png         # Historical pre-workspace social card (retained)
└── README.md             # This file
```

---

## 2. Files

| File | Description | Status |
|------|-------------|--------|
| [logo.svg](logo.svg) | Flat toolbox logo, accent teal, no text. Used as favicon and header mark. | ✅ Active |
| [directory-hero.png](directory-hero.png) | README screenshot of the Sea workspace, captured from the production build. | ✅ Active |
| [og-banner.png](og-banner.png) | Historical pre-workspace card, retained unchanged. The current generated card is `public/og.png`. | Historical |

---

## 4. Related

| Document | Relationship |
|----------|--------------|
| [Parent](../README.md) | Repository root |
| [`public/logo.svg`](../public/logo.svg) | Build-served copy of the logo |
| [`public/og.png`](../public/og.png) | Build-served copy of the social card |
| [`scripts/generate_og_card.py`](../scripts/generate_og_card.py) | Reproducible generator for the OG banner |
