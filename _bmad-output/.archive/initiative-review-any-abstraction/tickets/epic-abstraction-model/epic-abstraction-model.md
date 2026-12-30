---
type: epic
title: "The abstraction model of a technical document"
parent: initiative-review-any-abstraction
sources: [docs/records/decisions.md]
status: dropped
refined: false
---

# The abstraction model of a technical document

## Description

A document is read into 1 model of abstractions, in 2 trees, and the model is rendered for a judge 1 abstraction at a time.

## Outcome

A document has an abstraction model with the design it describes and its own structure, and a judge reads 1 abstraction with its parent and siblings per item.

## Done when

- Every ticket of this epic is done or dropped, and a document has an abstraction model with the design it describes and its own structure, and a judge reads 1 abstraction with its parent and siblings per item.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474), and the rules that the book limits to code stay out.

## References

- source — docs/records/decisions.md, D426
- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md

## Notes

- Dropped: 2026-12-10 — the epic no longer fits the epic map of the PRD, which cuts the first release into the thin slice and the full extraction, so its 2 stories moved into epic thin-slice (the Abstraction item and the judge match by declared inputs, as stories 7.1 and 7.2) and no story is left; its history stays in the ticket tree and in git.
