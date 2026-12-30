---
id: 11
type: story
title: "The eval lines of the step engine"
parent: epic-step-engine
covers: [E13-REQ-20, E13-REQ-21]
okrs: []
invariants: [INV-1, INV-2, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [9, 10]
refined: true
hitl: false
risk: high
---

# The eval lines of the step engine

## Description

Building step K (wave 6). The expected and forbidden lines of the present documents and judge cases follow the new checks. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- plugins/laminar/evals/abstraction-review/*/expected.md, held-out.md, judges/, README.md

## Requirements

- **E13-REQ-20 — Eval lines:** Each expected and forbidden line shall quote only sentences that a question file holds, 1 decision in 2 places shall be 1 line with both ids, IM1 shall have a line with 2 different values, and no line shall stand on a pair such as 2 addresses of an order.
- **E13-REQ-21 — Held-out files:** The held-out files shall be changed by an agent that writes no prompt, and no builder of a prompt shall open them.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-20 | The files of this story | Eval lines holds | Read |
| E13-REQ-21 | The files of this story | Held-out files holds | Read |

Verify: Read each changed line against its check and its question file.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D524 (a) and D522 (a): the lines name the failure and never the id of a question (story 10.35 of epic test-evaluate-fix), and places that state 1 decision with the same answer are a clean line, for a finding and for a question to the writer alike, also where nobody is named.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
