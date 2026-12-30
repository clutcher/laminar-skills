---
id: 266
type: story
title: "The trigger eval and the call of a process outside BMad"
parent: backlog
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-28, E09-REQ-29, E09-REQ-87, E09-REQ-94]
okrs: []
invariants: [INV-5, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: medium
---

# The trigger eval and the call of a process outside BMad

## Description

The trigger eval of the review skill runs on its written prompts, and a process outside BMad calls the review on a fictional document, once as a file and once as text in the request, and reads its findings file.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-28 — Trigger eval (OKR-11):** WHEN the trigger eval runs, the skill shall start on each should-start prompt and on no should-not-start prompt.
- **E09-REQ-29 — Outside process:** WHEN a process outside BMad calls the review on a fictional document, as a file and as text in the request, it shall read the findings file.
- **E09-REQ-87 — 1 review for 1 prompt:** WHEN the trigger eval runs on prompts that ask for a review of code, no prompt shall start both `abstraction-review` and the code review.
- **E09-REQ-94 — 1 run from a branch:** WHEN the input from code is written, 1 run shall go from a branch to the report by the steps of the skill file, with its go, estimate and measured cost.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-28 | The written trigger prompts | The skill starts on each should-start prompt and on no should-not-start prompt | Trigger eval |
| E09-REQ-87 | Prompts that ask for a review of a branch, a pull request, a commit or files | No prompt starts both reviews | Trigger eval |
| E09-REQ-94 | A branch of an eval repository | A report by the steps of SKILL.md alone, which says what was not judged | Run record |
| E09-REQ-29 | A fictional document as a file and as text in the request | The caller reads the findings file of each run | Run record |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when the skill starts on each should-start prompt and on no should-not-start prompt, and a process outside BMad reads the findings file of a run on a file source and of a run on a text source.

## References

- parent — _bmad-output/backlog/backlog.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR22, CAP-6
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-14
- source — docs/records/decisions.md, D426, D432, D495

## Notes

- Decision: 2026-12-25 — by D524 (h) the review also takes code, so this eval waits for story 15.21, which writes the prompts on code, and it also reads that no prompt starts both reviews.
- Paid runs, each under the spending limits of the person who runs the session (INV-12): the trigger eval and 2 calls of the review on a fictional document.
- The trigger eval stays in the first release (D510, OQ-12). The call of the review with a file of decided findings (D465) is read here too.
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Decision: 2026-12-24 — D519: this story runs on the step engine of epic step-engine, with its 5 commands, and a judge here means a check.
- Decision: 2026-12-25 — phase 1 writes the input from code with no paid run (story 15.21), so this story also runs it from a branch to the report (E09-REQ-94).
- 2026-12-30 — `after` no longer names stories 15.21, 6.1 and 6.5, which D524 (yy) dropped with the skill abstraction-review; the trigger cases that this eval runs are those of the skill review.
- 2026-12-30 — moved from epic-test-evaluate-fix 9 by D526 (a), and its older waits are removed: the trigger eval of release 0.80.3 passed 29 of 38; what is left is the prompts that fail and the call from outside BMad. Backlog 245 and 256 hold parts of it.
