---
id: 8
type: story
title: "The Haiku test of each generic judge"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-27]
okrs: [OKR-9]
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: medium
---

# The Haiku test of each generic judge

## Description

Each generic judge runs on Haiku on its held-out items, and its result is recorded against its Sonnet result. A judge moves to Haiku alone, by its own judge file, only where it matches Sonnet on items it was not tuned on.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-27 (OKR-9) — Haiku test:** WHEN a judge runs on Haiku on its held-out items, its result shall be recorded against its Sonnet result, and the judge shall move to Haiku only where it matches; the bands are held-out items for every judge, 1 judge that matches, and half the judges (D510).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-27 | Each judge on Haiku and on Sonnet | Both results recorded on held-out items | Haiku test of the skill run-eval |
| E09-REQ-27 | A judge that matches | Its own judge file moves to Haiku | Read of the judge file |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when the Haiku result of each judge is recorded against its Sonnet result on held-out items, each judge that matches has its own judge file moved to Haiku, and each judge that does not match stays on Sonnet with the record.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OKR-9, NFR3, NFR4
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-18
- source — docs/records/decisions.md, D265, D335, D495, D511

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 1 Haiku arm for each of the judge files that stay in the release after the gate of D510 (up to 6: PF1, IM1, IM2, WM1, CF1 and UP1), on held-out items.
- A move of a judge file to Haiku changes its frontmatter model, so it needs a wording-test record (E09-REQ-10).
- The bands of OKR-9 are ruled by D510 (OQ-13).
- Dropped: 2026-12-18 — void: the Haiku test of each judge falls away because every agent starts on Haiku at low effort (D498); story 10.17 holds the move to a larger model on a failed measure.
