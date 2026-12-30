---
id: 2
type: story
title: "The laminar review of the new code and its fixes"
parent: epic-test-evaluate-fix
covers: [E09-REQ-08, E09-REQ-11, E09-REQ-12]
okrs: []
invariants: [INV-10, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: medium
---

# The laminar review of the new code and its fixes

## Description

The laminar review runs on the new scripts of the engine, and each finding is fixed or answered with a recorded reason. The review of the code is the first read of the code by a reviewer, so it waits for the free checks to be clean.

## Requirements

- **E09-REQ-08 — Review of the code:** WHEN the laminar review runs on the new scripts of the engine, the builder shall fix each finding or record the reason against it.
- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.

## Invariants & Boundaries

- Binding invariants: `INV-10`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-08 | The new scripts of the engine | A report of findings with their places | Laminar review |
| E09-REQ-08 | Each finding | Fixed, or a reason recorded against it | Read of the record |
| E09-REQ-11 | The review | No start before the go | Session record |
| E09-REQ-12 | The review | Estimate before, measured cost after | Session record |

Verify: Done when the report of the laminar review is read, each finding stands fixed or has a recorded reason, the unit tests and the checklist run clean again after the fixes, and the estimate and the measured cost of the review are recorded.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR1
- source — docs/records/decisions.md, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the laminar review of the new scripts; the person who runs the session gives the go.
- A fix of an agent body asks for a new wording-test record (E09-REQ-10).
- The review reads only the new code of the engine and never changes the code review (INV-10).
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Decision: 2026-12-24 — D519: this story runs on the step engine of epic step-engine, with its 5 commands, and a judge here means a check.
- Decision: 2026-12-25 — the free checks that this story waits for are story 15.24, which ends phase 1.
- 2026-12-26: this review comes before story 10.17 and blocks no other measure.
- Decision: 2026-12-27 — D524 (yy): story 1.3 of _bmad-output/.archive/initiative-code-review-on-the-new-engine reviews the code that becomes the engine of the code review, after it is extended. This story leaves that code out, so no code is paid for twice, and its stored findings on that code count there.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.4, by D526 (a).
