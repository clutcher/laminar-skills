---
id: 15
type: story
title: "The document grader and the integrity pass"
parent: epic-thin-slice
covers: [E01-REQ-14]
okrs: [OKR-1, OKR-2, OKR-3, OKR-6]
invariants: [INV-5]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The document grader and the integrity pass

## Description

A grader reads a findings file by item id and place against the expected and forbidden lines of an eval document, and an integrity pass proves that each expected line is live for a check that can raise it. The cost of a run is read from the transcripts.

## Requirements

- **E01-REQ-14 — Case form:** The case form for documents shall hold the expected and forbidden lines with their item id and place.
- **E01-REQ-14 — Grade a line:** The grader shall report each expected line as kept or missed and each forbidden line as hit or clear, by item id and place.
- **E01-REQ-14 — Held-out part:** The grader shall report the held-out part of a document apart from the rest.
- **E01-REQ-14 — Live lines:** IF an expected line names a failure that no check of the first release can raise, THEN the integrity pass shall fail.
- **E01-REQ-14 — Cost read:** The grader shall read the cost of a run per stage from the transcripts.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only)
- Must not change: `grade.mjs` and the grading of the code cases.
- Fixed by a ruling: the case form holds each expected and forbidden line with the check id of D492 that can raise it (D467, D493); the form of the case files follows the steps that the skill `run-eval` names. The builder decides no design detail the architecture holds.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-14 | A hand-made report with a kept line | Kept | Unit test |
| E01-REQ-14 | A hand-made report with a missed line | Missed | Unit test |
| E01-REQ-14 | A hand-made report that hits a forbidden line | Hit | Unit test |
| E01-REQ-14 | An expected line no check can raise | The integrity pass fails | Negative unit test |

Verify: Read the unit tests of the grader and the integrity pass on hand-made reports and read that each row of the table has a written test. The builder runs no test and no integrity pass (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR25, FR26, NFR1
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, story 9; AD-17
- source — docs/records/decisions.md, D265, D467

## Notes

- Paid runs: none.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.28, which changes the grade of the skill `run-eval` to the raw results of the judges (D501).
