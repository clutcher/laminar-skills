---
id: 6
type: story
title: "The per-case A/B of each generic judge after the verify stage"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-23, E09-REQ-36]
okrs: [OKR-8]
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# The per-case A/B of each generic judge after the verify stage

## Description

Each generic judge runs 3 times on its eval document, and the A/B reads whether each planted failure of that judge is kept in 2 of the 3 runs after the verify stage, with its cost recorded.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-23 (OKR-8) — Per-case A/B:** WHEN a judge runs 3 times on its eval document, each planted failure of that judge shall be kept in at least 2 of the 3 runs after the verify stage (passable), in 3 of 3 (good), or in 3 of 3 with the same rule id and place (excellent) (D510).
- **E09-REQ-36 — Per-check gate:** A check that misses the release number of E09-REQ-104 shall first get, after the verdict of E09-REQ-52, 1 rewording or split of its question or a change of its flow, on Haiku, and then leave release 1 as a backlog ticket with its measured result (D524 v, w).

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-23 | 3 runs of each judge on its eval document | Each planted failure kept in at least 2 of 3 runs after verify | Per-case A/B of the skill run-eval |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when each planted failure of each judge is kept in at least 2 of 3 runs after the verify stage, the runs where it is kept in 3 of 3 with the same rule id and place are listed, the cost of each judge is recorded against its cost plan, and each judge that fails its gate of D510 is a backlog ticket with its measured result.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OKR-8, NFR3, NFR4
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-18
- source — docs/records/decisions.md, D143, D265, D335, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 3 runs for each of the 6 judge files PF1, IM1, IM2, WM1, CF1 and UP1, each run with its cost plan and its measured cost per stage (D510).
- Effort is no lever in an A/B (D335).
- The bands of OKR-8 are ruled by D510 (OQ-13) and the gate of each judge by D510: a failing judge becomes a backlog ticket with its measured result, and only a PF1 failure blocks the release.
- Dropped: 2026-12-18 — void: the per-case A/B after the verify stage has no place in an engine with no verify stage; story 10.17 reads the flips over 3 runs of the whole suite (D501).
