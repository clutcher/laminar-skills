---
id: 2
type: story
title: "The judge match by declared inputs and the judge file"
parent: epic-thin-slice
after: [1, 5]
refined: false
hitl: false
---

# The judge match by declared inputs and the judge file

## Description

Each rule record declares the inputs it needs, and the plan sends it every item whose kind and fields give those inputs, many to many, with the kind other reaching each judge whose inputs it holds. The judge file of 1 call holds the item with its parent and siblings and only the inputs the record needs.

## Requirements

Verify: Done when a test at no model cost lists the items each record reaches on each of the 3 fictional documents, an item that lacks a declared input reaches no judge, and no map of kinds to judges exists.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR11, INV-9, NFR2
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-8, AD-9, AD-17
- source — docs/records/decisions.md, D437

## Notes

- Open for the party review: AD-8 is PROPOSED: a closed list of input names, a fixed rule for what gives each input, and no mode filter.
- Open for the party review: AD-9 is PROPOSED: no presence screen in the first release (OQ-7), and disagreement 5 of the architecture with the PRD: the brief keeps a screen.
- Open for the party review: AD-17 is PROPOSED: the cost plan counts every stage including the verify stage, and says filtered only where a filter was passed.
