---
title: Subnet planner workspace
description: Tool-private rendering for proportional subnet maps and selection.
tags:
  - type: directory-readme
  - domain: networking
---

# Subnet planner workspace

`SubnetMap.jsx` renders a proportional SVG over the root address range. The
map and leaf table share a canonical CIDR selection. The map has one tab stop,
with arrow keys and Home/End moving between leaves. The table provides an
equivalent text-sized target for every subnet. Invalid leaves are identified
with text in the table and accessible descriptions in the map. All rule checking
and plan state changes remain in the pure modules under `src/lib/`.
