---
id: 7
type: story
title: "The document extractor with the quoted-name check"
parent: epic-thin-slice
after: [1]
refined: false
hitl: false
---

# The document extractor with the quoted-name check

## Description

A script outlines the markdown document, 1 extractor agent reads each batch of sections, and a script drops every name, boundary, limit or user that does not stand word for word in its cited lines. A rule with no owner stays its own item under each section that states it.

## Requirements

Verify: Done when the extraction of each of the 3 fictional documents holds only names that stand in the document, and a name that fails the check is dropped with its reason.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR5, FR6, INV-3, INV-4
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-4, AD-5
- source — docs/records/decisions.md, D426, D433, D292

## Notes

- Open for the party review: AD-5 is PROPOSED: a script outline, 1 extractor agent per section batch, the quoted-name check by script, and coverage before any judge.
- Open for the party review: AD-3 is PROPOSED: a closed kind list with the kind other, and a table gets the kinds table and column (OQ-4, OQ-16).
- Open for the party review: AD-4 is PROPOSED: the item id is its tree and its name path (OQ-10).
