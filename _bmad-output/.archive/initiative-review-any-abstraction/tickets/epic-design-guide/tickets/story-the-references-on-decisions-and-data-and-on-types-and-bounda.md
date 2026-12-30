---
id: 5
type: story
title: "The references on decisions and data and on types and boundaries"
parent: epic-design-guide
covers: [E07-REQ-14, E07-REQ-15]
okrs: []
invariants: [INV-1, INV-2, INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [4]
refined: true
hitl: false
risk: medium
---

# The references on decisions and data and on types and boundaries

## Description

The guide references for the failures of decisions and data, IM1 and IM2, and for the 2 principles with the boundary name that decides the fix, each in the words of the book.

## Requirements

- **E07-REQ-14 — Decisions and data:** The reference on decisions and data shall hold the failure questions of IM1 and IM2 with their book sentences.
- **E07-REQ-15 — Types and boundaries:** The reference on types and boundaries shall hold the 2 principles and the boundary name that decides the fix, in the words of the book, and no rule narrower than the book.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-7`, `INV-8`
- Must not change: the guide files of story 2.4.
- Fixed by a ruling: no rule narrower than the book (D509); the 2 principles with their procedures in the words of the book (E07-REQ-03).
- Fixed by the architecture, AD-16: the reference holds the failure question and the Guide sentence of each check, and the fix by the 2 principles.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-14 | The reference on decisions and data | IM1 and IM2 failure questions with book sentences | Read |
| E07-REQ-15 | The reference on types and boundaries | The 2 principles and the boundary name, in the words of the book | Read |

Verify: Read the 2 references against the manuscript sentences they quote; the builder runs no checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D501, D509

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e44d7caf.
- Run owed in phase 2: story 10.1 (rules checks) and story 10.19, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - correctness (type per state, entry check) is left to a later version
  - same vocabulary rows as 2.4
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.6 of epic step-engine replaces the failure questions of IM1 and IM2 in `decisions-and-data.md`. The text above stays as the record of what was written.
- 2026-12-30 — Dropped: D525 (e) replaces the layout of the guide, so the 2 references that this story read are gone.
