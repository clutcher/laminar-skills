---
id: 30
type: story
title: "REST callers the route search cannot see"
after: []
refined: false
hitl: false
---

# REST callers the route search cannot see

## Description

A path built from a constant declared elsewhere, and a route with fewer than 2 static segments, find no caller in `EntryBoundaryCallers`.

## Requirements

Verify: Done when both gaps are closed with no rise of false callers on the eval cases.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-13: the entry-boundary caller search misses an imported constant and names under 4 characters.
