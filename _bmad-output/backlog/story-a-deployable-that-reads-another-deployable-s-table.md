---
id: 3
type: story
title: "A deployable that reads another deployable's table"
after: []
refined: false
hitl: false
---

# A deployable that reads another deployable's table

## Description

A system-scale finding where 1 deployable reads a database table that another deployable owns, naming any enforcement such as an architecture test. No finding where the repository declares the table a shared contract.

## Requirements

Verify: Done when a judge raises it on an eval case and stays silent on the shared-contract twin.

## References

- source — docs/records/decisions.md, D23
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/tickets/story-the-incomplete-mental-model-judge.md

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-10: linked: the row 2 writers of 1 table of a document is this rule, and the generic Incomplete Mental Model judge of the initiative review any abstraction can raise it there.
