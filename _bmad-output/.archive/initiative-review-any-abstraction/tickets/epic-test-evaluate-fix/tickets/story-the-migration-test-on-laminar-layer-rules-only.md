---
id: 7
type: story
title: "The migration test on laminar-layer rules only"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-24, E09-REQ-25, E09-REQ-26]
okrs: [OKR-12]
invariants: [INV-10, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# The migration test on laminar-layer rules only

## Description

The paid half of the migration test grades the generic judge, with the generic refuter and verifier, on the Prediction Failure lines of laminar-layer rules of today's method judge cases, and each miss is classed by the input the generic judge lacked. No judge is tuned on these cases.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-24 (OKR-12) — Migration share:** WHEN the paid half of the migration test finishes, the share of the expected lines of laminar-layer rules that the generic judge finds shall be recorded as measured (passable), at least 80 percent (good) or at least 95 percent (excellent) (D510).
- **E09-REQ-25 — Miss classed:** The migration record shall list each miss with the input the generic judge lacked.
- **E09-REQ-26 — No tuning on the cases:** IF a body of the generic review changes after a read of the eval cases of today's method judge, THEN the migration test shall be reported as tuned and its share shall not count.

## Invariants & Boundaries

- Binding invariants: `INV-10`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-24 | The paid half of the migration test | The share of expected lines found, recorded as OKR-12 | Graded run, after the go |
| E09-REQ-25 | Each miss | Listed with the input the generic judge lacked | Read of the record |
| E09-REQ-26 | The bodies of the generic review | No change after a read of the cases | Session record |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when the share of the expected Prediction Failure lines of laminar-layer rules that the generic judge finds is recorded as OKR-12, each miss is listed with the input it lacked, and the record states that no body was tuned on these cases.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, OKR-12
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, The migration test; AD-2, AD-19
- source — docs/records/decisions.md, D335, D432, D465, D474, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the paid half of the migration test, about $5 by the architecture.
- The test grades only the lines of laminar-layer rules by the sort of story 7.16, and never tunes a body on the eval cases of today's method judge, which the case list command of the architecture counts.
- Moved here from story 7.10, which keeps only the way in (D495).
- Dropped: 2026-12-18 — void: OKR-12 and the migration test are retired because the first release has only the type `generic-abstraction` (D503) and the move of the code review is decided later (D501).
