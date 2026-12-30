---
id: 21
type: story
title: "The sent pieces, the match with unsent and the message builder"
parent: epic-thin-slice
covers: [E01-REQ-07, E01-REQ-08, E01-REQ-29, E01-REQ-30]
okrs: []
invariants: [INV-4, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [18, 20]
refined: true
hitl: false
risk: high
---

# The sent pieces, the match with unsent and the message builder

## Description

Step 5 of the order of work, first part: the script that builds the sent pieces of an abstraction, the match of a judge with its abstractions by types and `requires`, with the list `unsent` and its reason, and the message that holds exactly the pieces that exist, in 1 fixed order and form.

## Requirements

- **E01-REQ-07 — Match by types and requires:** WHEN the plan runs, it shall send a judge only an abstraction of its types, not removed, not left out by a narrowing, whose sent pieces make its `requires` expression true, with exactly 1 abstraction per call (D498, D511).
- **E01-REQ-08 — Absence is no defect (INV-9):** IF an abstraction is not of the types of a judge, or its sent data does not make the `requires` expression true, THEN the plan shall send that abstraction to no call of that judge and list the pair as unsent with its reason.
- **E01-REQ-29 — Sent pieces:** The sent pieces script shall build for an abstraction the pieces of the piece table, the abstraction, its parent, its children, the decision index and the writers, and a removed abstraction shall stand in none of them.
- **E01-REQ-30 — Message:** WHEN a message is built, it shall hold exactly the pieces of `sends` that exist, in a fixed order and form, inline, with the `question` of the declaration printed as its line 2, and 2 plans of 1 abstractions file shall give equal messages byte for byte, each with its hash (D511, D508).

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`
- Must not change: the match of the code review.
- Fixed by a ruling: a judge answers pass or fail only and gets only an abstraction that gives every input its check needs (D511); each call judges 1 abstraction (D498); a piece that `requires` does not name is sent where it exists and never blocks a call (D511); the question is printed by the script (D508).
- Fixed by the architecture: `plan/SentPieces.mjs` is new, `plan/JudgeMatch.mjs` is slimmed, `plan/JudgeFile.mjs` becomes `plan/MessageText.mjs`; a test that 2 plans of 1 abstractions file give equal messages byte for byte, and a test per check of the abstractions it is sent on the fixtures, which a reviewer reads before any paid run.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-30 | 2 plans of 1 abstractions file | Equal messages byte for byte, each with its hash | Read of the test |
| E01-REQ-07 | Each check on the fixtures | The test lists the abstractions the check is sent | Read of the tests |
| E01-REQ-08 | A thin abstraction | It is sent to no call and stands in `unsent` with its reason | Read of the tests |
| E01-REQ-29 | A removed abstraction | It stands in no sent piece | Read of the tests |

Verify: Read the 3 scripts and their tests against AD-8 and the sections The match and the message; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-6, AD-8, AD-9
- source — docs/records/decisions.md, D498, D511, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - ProjectNarrowings must export findNarrowingThatLeavesOutTheAbstraction(abstraction, checkId, narrowings) returning {conventionsFile, line} (story 3.7)
  - narrowing shape {checkId, itemNames, itemIdPrefix, conventionsFile, line} in matchFixture is stale
  - planFixture.mjs and judge-plan.test.mjs still old (7.22)
  - merge/RefuteAndVerify* import JudgeFile, which is deleted (7.25)
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces the sent pieces, the match and the message builder. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.5 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
