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

`print.css` is loaded with the planner only. Its print rules hide the surrounding
workspace and plan controls, put the complete ledger into the page flow, and
repeat column headings. Invalid plans print a validation notice in place of
visual results. No screenshot, external style or remote service is needed.
