---
id: 19
type: story
title: "The 1-round goal of the architect on fictional briefs"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-44]
okrs: [OKR-10]
invariants: [INV-11, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [10, 17, "2.8"]
refined: true
hitl: true
risk: high
---

# The 1-round goal of the architect on fictional briefs

## Description

The architect writes a fictional shop brief with the guide through the hook, the review runs, and the result is read as 0 fails after round 1 or 0 fails after at most 1 fix with the guide and a second review. This goal blocks the first release at its Passable band (D510).

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-44 — 1 round with the guide (OKR-10):** WHEN the architect writes a fictional brief with the guide through the hook, the first review shall be read for 0 fails (Good, on 1 brief) or for 0 fails after at most 1 fix with the guide (Passable, on 1 brief), and the result shall be reported and shall block nothing in release 1 (D524 w).

## Invariants & Boundaries

- Binding invariants: `INV-11`, `INV-12`
- Fixed by a ruling: the goal is read on fictional briefs of a shop, not on the eval documents, beside OKR-1 so a review that finds nothing by missing failures does not count (D501, D510).
- Each brief is a run of the architect and the review, so it asks its own go (`.claude/rules/session-work.md`, section 3), with its estimate stated first.
- Where the goal fails because of the architect agent and not of the judges or the guide, the test phase may relax it on that evidence and records it (D510).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-44 | 1 brief through the hook | 0 fails in the second review after at most 1 fix with the guide | End-to-end run, review output read |
| E09-REQ-44 | The 1 fix of an UP1 fail | The fix moves the detail under an inner abstraction rather than renaming the abstraction | The brief before and after the fix read |
| E09-REQ-44 | A document that dodges its brief | It counts as a fail of that brief, and the cause of each fail is marked | Record read beside the counting rule |

Verify: Done when the briefs are run on the go of the person who runs the session, the first and the second review are read, OKR-10 is recorded at its band, and for each UP1 fail that the 1 fix answers it is recorded whether the fix moved the detail under an inner abstraction or renamed the abstraction.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15, AD-16
- source — docs/records/decisions.md, D501, D510

## Notes

- Paid runs: yes, 1 architect run and 1 or 2 reviews per brief; the estimate and the go come first.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-23 — D516 d: the counting rule holds the bands of D509 and D510 only, keeps the step that marks the cause of each fail, and counts a document that dodges its brief as a fail (story 12.10).
- Decision: 2026-12-24 — D519: this story runs on the step engine of epic step-engine, with its 5 commands, and a judge here means a check.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.1, by D526 (a).
