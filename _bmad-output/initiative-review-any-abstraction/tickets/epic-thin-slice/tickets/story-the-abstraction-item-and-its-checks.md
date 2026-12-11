---
id: 1
type: story
title: "The Abstraction item and its checks"
parent: epic-thin-slice
after: []
refined: false
hitl: false
---

# The Abstraction item and its checks

## Description

1 item form holds the name, the kind and its kind word, the boundary, the contents, the parent, the users, the stated limits, the change mark, the partial mark and the source places, in 2 trees: the design the document describes and the structure of the document itself. The siblings derive from the parent and are never stored.

## Requirements

Verify: Done when an items file of a fictional document holds both trees, a script checks that every name, boundary and limit stands word for word in its cited lines, and the item id is the same in 2 runs of 1 document.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR1, FR2, FR3, FR4
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-3, AD-4
- source — docs/records/decisions.md, D426, D428, D433

## Notes

- Open for the party review: AD-2 is PROPOSED: the Abstraction item is the only input of the engine, and every way in writes 1 items file (OQ-4).
- Open for the party review: disagreement 3 of the architecture with the PRD: FR2 lists the siblings as a field of the item, and the architecture derives them from the parent and stores no siblings field, so the 2 cannot disagree.
- Open for the party review: AD-3 is PROPOSED: a closed kind list with the kind other, and no judge chosen by kind alone (OQ-4, OQ-16).
- Open for the party review: AD-4 is PROPOSED: the item id is its tree and its name path (OQ-10).
