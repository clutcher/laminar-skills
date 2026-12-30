---
id: 11
type: story
title: "The A/B of the guide that decides whether it ships"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-32]
okrs: [OKR-10]
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# The A/B of the guide that decides whether it ships

## Description

The architect writes the fictional brief with the guide and without it, the review counts the kept findings of each arm, and the guide joins the first release only if the count with the guide is lower.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-32 (OKR-10) — A/B of the guide:** WHEN the A/B of the guide finishes, the count of kept findings with the guide shall be recorded against the count without it, and the guide shall ship only where the count is lower; the bands are fewer, at least 30 percent fewer and at least 50 percent fewer (D510).

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-32 | The brief with and without the guide | The 2 counts recorded and the release decision recorded | A/B of the skill run-eval |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when the count of kept findings with the guide is recorded against the count without it, and the guide is recorded as shipping in the first release only if the count with the guide is lower, or as shipping after it.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OKR-10, section Epic map and release slices, E07
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D432, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 2 arms of the A/B on 1 fictional brief, with the review of each result.
- The guide decides its release by this A/B; a topic slice is written only where the core misses a planted failure of that topic (AD-16).
- The bands of OKR-10 are ruled by D510 (OQ-13).
- Dropped: 2026-12-18 — void: the guide ships in the first release (D501), so no A/B decides it; story 10.19 measures the 1-round goal (D510).
