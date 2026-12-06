---
title: "Sentinel token attribution"
description: "Pinned palette source and retained upstream code license"
date: "2026-12-05"
tags:
  - type: reference
  - domain: design-system
---

# Sentinel token attribution

`sentinel-tokens.css` is a byte-for-byte copy of `shared/tokens.css` from
[Sentinel Website Framework](https://github.com/vintagedon/sentinel-website-framework)
at accepted PR #9 merge `f6fb656ca8cffb398063f757b658712763b9aa08`.
No later upstream commits are included. Local consumer aliases live separately in
`design-tokens.css`; the upstream 23 role values are unchanged.

Sentinel code is MIT licensed. Its documents and datasets are CC BY 4.0 under
`LICENSE-DATA`; no documentation or dataset is copied here. The design contract and
implementation guide informed this local React/CSS adapter. Ember's upstream
Gruvbox provenance is recorded in Sentinel `DESIGN.md` at the pinned commit.

## Upstream code license

```text
MIT License

Copyright (c) 2026 VintageDon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

SCOPE: This license applies to all source code files in this repository,
including but not limited to: .py, .ps1, .sh, .js, .ts, .go, .rs, .sql files
and any other executable or compilable code.

For documentation, datasets, and other non-code content, see LICENSE-DATA.
```
