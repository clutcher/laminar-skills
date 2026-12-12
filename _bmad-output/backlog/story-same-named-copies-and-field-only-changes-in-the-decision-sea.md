---
id: 33
type: story
title: "Same-named copies and field-only changes in the decision search"
after: []
refined: false
hitl: false
---

# Same-named copies and field-only changes in the decision search

## Description

The decision search drops same-named declarations in other files, and a class changed only in fields or cases gets no class-level search; both were measured and set aside as noise. The self-match of dependency types in the stem search is the first fix if reopened.

## Requirements

Verify: Reopens on a measured miss that a reader of the copy would have needed.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because cost, stored-run and report form; none changes what is kept after round 1)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-11: the removed-method relation leaves out renamed methods, test or stub classes, draft names and fields; see backlog 62.
