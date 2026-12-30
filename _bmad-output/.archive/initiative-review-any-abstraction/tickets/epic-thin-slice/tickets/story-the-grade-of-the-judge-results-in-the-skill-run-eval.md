---
id: 28
type: story
title: "The grade of the judge results in the skill run-eval"
parent: epic-thin-slice
covers: [E01-REQ-14, E01-REQ-39]
okrs: []
invariants: [INV-5]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [18, 26]
refined: true
hitl: false
risk: medium
---

# The grade of the judge results in the skill run-eval

## Description

The skill `run-eval` grades kept findings after the verify stage today; this story changes it to grade the raw results of the judges by abstraction id and check id, with the integrity pass and the drop counts that OKR-1 to OKR-3 read.

## Requirements

- **E01-REQ-14 — Grader:** The grader of the skill `run-eval` shall report each expected line of an eval document as kept where its pair has a fail result in that run and each forbidden line as hit where its pair has a fail result, by abstraction id and check id, and the integrity pass shall fail an expected line that no check can raise.
- **E01-REQ-39 — Drop counts:** The grade shall count each fail whose why or place names a part that the document does not state, count the dropped returns by reason beside it, and report the share of unsent pairs per judge (OKR-3 reading).

## Invariants & Boundaries

- Binding invariants: `INV-5`
- Must not change: the grade of the code review cases and the cost reading of the skill beyond the stage list.
- Fixed by a ruling: each expected line is kept where its pair has a fail result in that run, each forbidden line is hit where its pair has a fail result; a fix in the why counts as a defect of the judge (D501, D509).
- Fixed by the architecture, section The grade of a run; the skill `run-eval` is slimmed in `.claude/skills/run-eval/` with its tests on hand-made results.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-14 | A hand-made results file | Each expected line reads kept or missed and each forbidden line hit or clear, by id | Read of the tests |
| E01-REQ-14 | An expected line no check can raise | The integrity pass fails it | Read of the tests |
| E01-REQ-39 | A results file with dropped returns | The grade counts the drops by reason and the unsent share per judge | Read of the tests |

Verify: Read the grader, the integrity pass and the tests against the section The grade of a run; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, AD-24
- source — docs/records/decisions.md, D265, D501, D509, D510

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 4f6b9c1d.
- Run owed in phase 2: story 10.1 (document-grade.test, 21 tests, and the integrity pass) and story 10.17, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - check-documents throws if readAbstractionsFile refuses a frozen file; it should report
  - vocabulary rows PairState and others; retire the grade-document row (line 673)
  - the guard is documented in run-eval but no abstraction suite driver exists yet
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.10 of epic step-engine replaces the grade of judge results. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.10 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
