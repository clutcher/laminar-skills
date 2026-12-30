---
id: 7
type: story
title: "IM.mjs holds the 2 checks with the questions IM1 to IM9"
parent: epic-settled-engine
covers: [E09-REQ-67, E15-REQ-10, E15-REQ-30]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# IM.mjs holds the 2 checks with the questions IM1 to IM9

## Description

`IM.mjs` holds the 2 checks `IM/decisionInSeveralPlaces` and `IM/changeInSeveralPlaces` with their flows as built, and each question has its id. No question changes its words. IM9 is 1 question with 1 agent file, asked by 2 steps.

**Files.**

- plugins/laminar/skills/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/IM.mjs (new), IM1.mjs and IM2.mjs (delete)
- plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/: IM1 to IM9, moved and renamed

**Depends on:** 15.2. **May run beside:** 15.3, 15.4, 15.6, 15.8, 10.50, 10.51, 15.19.

## Requirements

- **E09-REQ-67 — Same results after a move:** WHEN a script or an agent file only moves or takes a new name, its questions shall give the same messages and the same results on the stored abstractions files and answers as before; a check whose questions or order D524 (n) changes is not held to this.
- **E15-REQ-10 — Ids of IM:** The questions of Incomplete Mental Model shall carry the ids IM1 to IM9.
- **E15-REQ-30 — Left-out places:** IF an answer leaves out a place, THEN the answer shall be invalid, and a pair with a missing answer of either side shall be not judged (D524 s).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-67 | Stored abstractions files and answers | The same messages and findings as before | Comparison by script, at no model cost |
| E15-REQ-10 | The script and the agent folder | IM1 to IM9, each 1 time | Read |
| E15-REQ-30 | An answer that leaves out a place, and a pair with 1 side missing | The answer is invalid; the pair is not judged | Script test |

Verify: results on stored files gives the same messages and findings as before.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 6
- source — docs/records/decisions.md, D524

## Notes

- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Open: no line records that `results` on stored files gives the same messages and findings as before the move.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the compare of the messages and findings of `results` on stored files before and after the move.
