---
id: 10
type: story
title: "The graders of the step engine"
parent: epic-step-engine
covers: [E13-REQ-19]
okrs: []
invariants: [INV-5, INV-6]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [8]
refined: true
hitl: false
risk: medium
---

# The graders of the step engine

## Description

Building step J (wave 5). The grade of a run, the flips and the stage costs read the new results. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- plugins/laminar/evals/grade-document.mjs, stage-costs-of-a-run.mjs
- .claude/skills/run-eval/ with scripts, tests and SKILL.md
- tests document-grade, documentCaseFixture

## Requirements

- **E13-REQ-19 — Graders:** The graders shall compare the `Details` of a UP1 line as a set with `cites` with the verdict wrong details, count a check that is not judged as missed and as a flip where another run judged it, count flips per check and per step on closed fields, and read stage costs from the call labels.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-19 | The files of this story | Graders holds | Read |

Verify: Read the scripts against section 6 and their tests on hand-made results.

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
- Decision: 2026-12-25 — by D524 (a): the graders name the failure and never the id of a question (story 10.35 of epic test-evaluate-fix).
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
