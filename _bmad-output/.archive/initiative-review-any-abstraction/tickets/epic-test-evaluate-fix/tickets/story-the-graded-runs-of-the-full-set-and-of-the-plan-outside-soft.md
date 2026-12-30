---
id: 5
type: story
title: "The graded runs of the full set and of the plan outside software"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-20, E09-REQ-21, E09-REQ-22]
okrs: [OKR-4, OKR-5]
invariants: [INV-5, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# The graded runs of the full set and of the plan outside software

## Description

The full set of eval documents of the epic E04 and the plan outside software are extracted and graded, the coverage report of each is read, and the table-name failure shows whether table items pay.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-20 (OKR-4) — Coverage:** WHEN the full set of eval documents is extracted, the coverage report of each shall list 100% of its stated parts as entered or left out with a reason.
- **E09-REQ-21 (OKR-5) — Plan outside software:** WHEN the plan outside software is graded, the review shall keep at least half of its planted failures (passable), all (good) or all in 3 of 3 runs (excellent), each with 0 findings on its simple forms; this band has no release gate, and where it misses passable the release claims no reach beyond software and a backlog ticket records the result (D510).
- **E09-REQ-22 — Table kind:** The builder shall record whether the table items pay, read on the planted table-name failure.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-20 | The coverage report of each eval document | 100% of stated parts entered or left out with a reason | Coverage report |
| E09-REQ-21 | The plan outside software | Planted failures kept, 0 on simple forms | Grader of story 7.15 |
| E09-REQ-22 | The table-name failure | The table decision recorded | Read of the story Notes |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when at least 2 of 3 graded runs keep the planted failures of the full set with 0 findings on the simple forms, the coverage report of each document lists 100% of its stated parts, the plan outside software keeps its planted failures with 0 on its simple forms, and the table decision is recorded.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OKR-4, OKR-5, FR25, FR26
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-5, section Cost model
- source — docs/records/decisions.md, D426, D467, D495, D501

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the graded runs of the full set, 3 for the gate of 2 of 3, and 1 for the plan outside software.
- Decided by D493 (AD-3, OQ-16): a table gets the kinds table and column; this story reads on the planted table-name failure whether table items pay and records the answer as a dated Decision line.
- The bands of OKR-4 (coverage 100%) and OKR-5 are ruled by D510 (OQ-13); each run states its estimate against its cost plan and records the measured cost per stage (D510).
- Dropped: 2026-12-18 — merged into story 10.17, which runs the 4 judges on the whole eval suite, the plan outside software included, on the raw results (D501).
