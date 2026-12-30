---
id: 15
type: story
title: "The eval lines and the graders name the failure and never a question"
parent: epic-settled-engine
covers: [E09-REQ-67, E09-REQ-72, E15-REQ-31]
okrs: []
invariants: [INV-1, INV-2, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [28, 29]
refined: true
hitl: false
risk: medium
---

# The eval lines and the graders name the failure and never a question

## Description

An eval line stays right when a question changes, because it names the failure, the abstraction and the lines. A narrowing line names the check, as `PF/misleadingName`, which story 15.2 builds. An agent that writes no question changes the held-out files and prints only counts.

**Files.**

- plugins/laminar/evals/code-case-lines.mjs and abstractions-of-a-case-line.mjs, which hold check ids and must take the failures of FF, LI and LD, grade-code-case.mjs, grade-one-shot.mjs and eval-integrity/check-documents.mjs
- plugins/laminar/evals/abstraction-review/*/expected.md and held-out.md
- plugins/laminar/evals/grade-document.mjs
- .claude/skills/run-eval/scripts/flip-measure.mjs and the graders that read a check id

**Depends on:** 15.28, 15.29. **May run beside:** 15.9 to 15.14, 10.50, 15.19, 15.20.

## Requirements

- **E09-REQ-67 — Same results after a move:** WHEN a script or an agent file only moves or takes a new name, its questions shall give the same messages and the same results on the stored abstractions files and answers as before; a check whose questions or order D524 (n) changes is not held to this.
- **E09-REQ-72 — Failure and check, never a question:** Each expected and forbidden line, each grader and a decided finding shall name the failure, a narrowing line of a project shall name the check as `PF/misleadingName`, and none shall name the id of a question (D524 a, n).
- **E15-REQ-31 — Lines not graded:** The grader shall count a forbidden line that no answer judged as not graded, never as passed (D524 s).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-10`
- Must not change: The eval lines and the grader of the code review stay (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-72 | Each expected.md and held-out.md | Each line names a failure and no id | Script that prints counts and no held-out text |
| E09-REQ-67 | The stored results of the last graded runs | The same grade as before | Grade at no model cost |
| E15-REQ-31 | A forbidden line that no answer judged | Counted as not graded, not as passed | Script test |

Verify: Done when the grade of the stored results is the same as before and a search finds no question id in an eval line.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 2, and AD-13
- source — docs/records/decisions.md, D524

## Notes

- An entry that names 2 failures counts for both, so a line on either failure is met (story 15.28).
- Open question: how the gate of each check is read once a line names only its failure. Prediction Failure and Incomplete Mental Model hold 2 checks each, and only a miss on a misleading name blocks the release (E09-REQ-36, D510). Either the gate is read for each failure, or a line also carries the check name, which is no question id.
- No builder of a question opens a held-out file (E13-REQ-21).
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Open: no line records that the grade of the stored results is the same as before the change.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the compare of the grade of the stored results before and after the change.
