---
id: 9
type: story
title: "The Unnamed Part Failure judge UP1 on Haiku"
parent: epic-generic-judges
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-11, E03-REQ-12, E03-REQ-15, E03-REQ-18]
okrs: []
invariants: [INV-5, INV-6, INV-7, INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.20", "7.21", "7.23", "3.5"]
refined: true
hitl: false
risk: high
---

# The Unnamed Part Failure judge UP1 on Haiku

## Description

Step 6 of the order of work: the body and the declaration of UP1, which asks of each child of 1 parent whether it belongs to what the name of the parent describes, and answers every child as `part` or `detail` with what it serves, on the children of this parent only.

## Requirements

- **E03-REQ-01 — One question:** Each generic judge file shall declare 1 check whose question is the question of the book for its failure, in its key `laminarCheck`.
- **E03-REQ-02 — Declaration fields and own file:** Each judge file shall declare the `laminarCheck` fields of AD-7 and hold the check of 1 failure and id, named by its failure and id, so a check changes or moves to another model alone (D492, D501, D511).
- **E03-REQ-03 — Absence is no defect:** IF an abstraction does not make the `requires` expression of a check true, THEN the plan shall send it to no call of that check.
- **E03-REQ-04 — Whole only:** IF a check needs the whole, THEN its `requires` expression shall hold `!abstraction.partial`.
- **E03-REQ-05 — Failure only:** The body of each judge shall name no direction and no fix.
- **E03-REQ-06 — Model:** Each judge file shall set the model Haiku at low effort, and no judge shall move to a larger model before its own measure fails (D498).
- **E03-REQ-11 — Children of 1 parent:** The Unnamed Part Failure check UP1 shall run 1 call for each parent, with its children that are not removed, answer each child as `part` or `detail`, and fail exactly where at least 1 child is a detail.
- **E03-REQ-12 — Two parents:** No rule shall compare the naming dimension of 2 parents.
- **E03-REQ-15 — Rules of form:** Each judge body shall follow the generic body form of AD-22 in the rules of form.
- **E03-REQ-18 — Why of a fail:** The why of a fail shall say what a reader meets, at most 25 words, and never how to change the source; a fix suggested in the why counts as a defect of the judge (D509).

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-7`, `INV-8`, `INV-9`
- Must not change: the judge files of the code review and its checks.
- Fixed by a ruling: Haiku at low effort, a short body of the form of AD-22 with no numbered procedure (D498); pass or fail only (D511); 1 abstraction per call (D498); the check id UP1 (D492) and a declaration in the key `laminarCheck` (D501, D511, D508).
- Fixed by the architecture: `judge-unnamed-part-failure-up1.md` is rewritten; `sends` the abstraction, its parent and its children; `requires` `abstraction.name && size(children) >= 1 && !abstraction.partial` in the CEL form of D508; a fail exactly where at least 1 child is a detail and every sent child answered once; the question of the guide sentence is a sentence of the book (D509).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-11 | The judge body and the table of the 4 checks | It answers every sent child as `part` or `detail` | Read |
| E03-REQ-12 | The body | It compares no 2 parents | Read |
| E03-REQ-01 | The frontmatter | `laminarCheck` with the id UP1 and the type `generic-abstraction`, Haiku at low effort | Read |

Verify: Read the judge file against AD-22, the table of the 4 checks and the book sentences it quotes; the builder runs no wording test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-8, AD-22
- source — docs/records/decisions.md, D426, D492, D498, D503, D511

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.3 (wording-test record) and story 10.17 (3 runs), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - guide-records will differ until the UP1 book guide stands in checks-of-the-review.md (2.6)
  - abstraction-guide SKILL.md still has the old UP1 sentence (2.4)
  - vocabulary rows child (abstraction sense), sameDecisionAt, sameDataWriters, serves, 'Incoming writes:'
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.2 of epic step-engine replaces the UP1 judge file, its question and its answer. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.2 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
