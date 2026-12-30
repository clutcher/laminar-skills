---
type: epic
title: "The system-scale rules of correctness and performance"
parent: initiative-review-any-abstraction
covers: [CAP-9]
invariants: [INV-1, INV-2, INV-7, INV-8]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/backlog/story-the-system-scale-rules-of-correctness-and-performance-in-the.md]
refined: false
status: dropped
---

# The system-scale rules of correctness and performance

## Description

E08 of the PRD, later than the first release. The rules of the book that reach a system join the generic review: Have a Single Owner across modules, Validate at the Boundary at the edge of a system, Fail Fast per request, the threshold set by the business, and loops of calls between services. The epic carries backlog story 111 (D426).

## Outcome

The generic review judges the 4 book rules that reach a system, each by its own rule record, and reports a gap only where a failure of the book applies.

## Done when

- Every ticket of this epic is done or dropped, and each system-scale rule has a record and passes its per-case A/B after the verify stage.

## Boundaries

- Non-goal: any check that no failure of the book covers; those stay with the rubric of the writing process (D426).
- Non-goal: a start before the first release ships.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E08
- related — _bmad-output/backlog/story-the-system-scale-rules-of-correctness-and-performance-in-the.md
- source — docs/records/decisions.md, D426

## Notes

- Open for the party review: the architecture marks AD-8 and AD-9 PROPOSED, and a `screen` question may return for these rules where a presence question empties calls.
- Decision: 2026-12-10 — the epic is the cut of the PRD map E08; it waits for the first release by its place in the order, and the maintainer rules its start.
- Decision: 2026-12-24 — D519: where this epic or its story says judge of a rule, the rule is a check file on the step engine.
- 2026-12-30 — Dropped: D526 (a) keeps 4 epics, and this epic is none of them. Its 1 story is backlog entry 262, with no wait on stories 6.5 and 10.12, which the backlog cannot hold. It still waits on a ruling.
