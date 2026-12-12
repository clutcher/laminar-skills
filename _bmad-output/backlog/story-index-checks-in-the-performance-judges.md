---
id: 45
type: story
title: "Index checks in the performance judges"
after: []
refined: false
hitl: false
---

# Index checks in the performance judges

## Description

A search with no index, seen from the code and the migrations, through a new mechanism of the prepare scripts and the performance judges.

## Requirements

Verify: Reopens on a run in which such a search reaches the code and no judge raises it.

## References

- source — docs/records/decisions.md, D293

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it)
- 2026-12-12: audit correction C-9 (same report): the drop hint is void, because D293 (6) rules that the review should see a search with no index.
