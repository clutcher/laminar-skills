---
id: 6
type: story
title: "The reference of the checks of the review"
parent: epic-design-guide
covers: [E07-REQ-01, E07-REQ-02, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-16]
okrs: []
invariants: [INV-1, INV-2, INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The reference of the checks of the review

## Description

The fifth reference holds, for each of the 4 checks, its failure, its question and its Guide sentence with its label, the book's or the review's own, and 1 self-check failure question per named part, built from the `laminarCheck` declarations.

## Requirements

- **E07-REQ-01 — Core from the declarations:** The reference of the checks shall hold, for each check declared in a `laminarCheck` key, its failure, its question, its guide sentence and a self-check that the writer runs on the own work.
- **E07-REQ-02 — Self-check by failure:** Each item of a self-check shall be the question of 1 failure, called a failure question.
- **E07-REQ-04 — Laminar rules only:** The guide shall hold only laminar rules, no rule narrower than the book and no check id that no judge declares.
- **E07-REQ-05 — Review's own:** A guide sentence that is the own procedure of the review shall be labelled as the own procedure of the review and never as a sentence of the book; the guide sentence of UP1 shall be a book sentence (D509).
- **E07-REQ-06 — Book sentence:** Each rule of the guide shall cite its book sentence, and each quote shall stand in the manuscript.
- **E07-REQ-07 — Equal sentence:** The guide sentence of a rule shall equal the `guide` sentence of its declaration.
- **E07-REQ-16 — No check of WM1 or CF1:** The guide shall hold no section and no check of WM1 or CF1 (D503). It holds the 2 questions of the book on them, each with the label `(not asked by the review)`, for the writer of a draft (D525 b).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-7`, `INV-8`
- Must not change: the declarations of the judge files.
- Fixed by a ruling: the guide sentence equals the `guide` of its declaration (D501, D509); it holds no section and no check of WM1 or CF1 (D503), only the 2 questions of the book on them, each with the label `(not asked by the review)` (D525 b); the questions an author asks are called failure questions (D509).
- Fixed by the architecture, AD-16: PF1, UP1, IM1 and IM2 in the order of the book, each with a label `(book)` or `(the review's own)`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-07 | The reference | Each guide sentence equals its declaration's sentence | Read |
| E07-REQ-16 | The reference | No section and no check of WM1 or CF1 stands, only the 2 labelled questions | Read and search |
| E07-REQ-06 | Each quote | It stands in the manuscript | Read against the manuscript |

Verify: Read the reference against the 4 declarations and the manuscript; the builder runs no checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D501, D503, D509

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e44d7caf.
- Run owed in phase 2: story 10.1 (guide-records check), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - vocabulary rows guide records check (update), failure question (new), guide sentence (laminarCheck guide field)
  - agent-bodies.md line 109 could name the checks reference
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.6 of epic step-engine replaces the reference of the checks. The text above stays as the record of what was written.
- 2026-12-30 — Open: the check guide-records reports 0 defects, but no line records the read of the reference against the check declarations and the manuscript.
- 2026-12-30 — `after` no longer names story 2.5, which D525 (e) dropped with no replacement.
- 2026-12-30 — Dropped, by D526 (a): the keys and the layout that it describes are gone, and D525 gave the guide its new layout.
