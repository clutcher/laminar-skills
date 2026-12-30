---
id: 6
type: story
title: "PF.mjs holds the 2 checks with the questions PF1 to PF6"
parent: epic-settled-engine
covers: [E09-REQ-67, E15-REQ-09, E15-REQ-30]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [3]
refined: true
hitl: false
risk: high
---

# PF.mjs holds the 2 checks with the questions PF1 to PF6

## Description

`PF.mjs` holds 2 checks, `PF/misleadingName` with PF1 to PF4 and `PF/misplacedInnerPart` with PF5 and then PF6. No question changes its words. PF6 is asked only for the numbers that PF5 gives, and `decide` finds each answer by that number.

**Files.**

- plugins/laminar/skills/abstraction-review/analyse-abstractions/simplicity/prediction-failure/PF.mjs (new), PF1.mjs and PF2.mjs (delete)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/prediction-failure/: PF1 to PF6, moved and renamed

**Depends on:** 15.3. **May run beside:** 15.4, 15.7, 15.8, 10.50, 10.51, 15.19.

## Requirements

- **E09-REQ-67 — Same results after a move:** WHEN a script or an agent file only moves or takes a new name, its questions shall give the same messages and the same results on the stored abstractions files and answers as before; a check whose questions or order D524 (n) changes is not held to this.
- **E15-REQ-09 — Ids of PF:** The questions of Prediction Failure shall carry the ids PF1 to PF6, and PF5 and PF6 shall be the second check.
- **E15-REQ-30 — Left-out places:** IF an answer leaves out a place, THEN the answer shall be invalid, and a pair with a missing answer of either side shall be not judged (D524 s).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-67 | Stored abstractions files and answers of the old checks | The same messages and findings; call hashes may differ | Comparison by script, at no model cost |
| E15-REQ-09 | `plan` on a source with 3 inner abstractions | PF6 counted for each in the bound, asked only for the numbers of PF5 | Run by hand |
| E15-REQ-30 | An answer that leaves out a place, and a pair with 1 side missing | The answer is invalid; the pair is not judged | Script test |

Verify: results on stored files gives the same findings as before, with fewer calls in the second check.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 5
- source — docs/records/decisions.md, D524

## Notes

- A missing answer of PF6 on a part that PF5 does not name can no longer leave the check not judged, because that call is not made.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Open: no line records that `results` on stored files gives the same findings as before the move, with fewer calls in the second check.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the compare of the findings of `results` on stored files before and after the move.
