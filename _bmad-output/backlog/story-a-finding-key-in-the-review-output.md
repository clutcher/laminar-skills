---
id: 43
type: story
title: "A finding key in the review output"
after: []
refined: false
hitl: false
---

# A finding key in the review output

## Description

A key built by a script for each finding, matched to a decided entry across near-identical runs.

## Requirements

Verify: Reopens on a branch where the rename chain matters, or a second consumer that needs the key.

## References

- source — docs/records/decisions.md, D274

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because cost, stored-run and report form; none changes what is kept after round 1)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-3: the one-shot grade matches a decided or sent finding by its key alone, has no 'tail' mark (R56) and charges by abstraction span, not by cause lines. Until this lands, story 2.22 grades item by item by hand.
