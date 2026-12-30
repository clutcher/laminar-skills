---
id: 3
type: story
title: "The loader of the checks and the answer form"
parent: epic-step-engine
covers: [E13-REQ-07]
okrs: []
invariants: [INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# The loader of the checks and the answer form

## Description

Building step C (wave 2). The loader of a checks folder and the form of an answer; the old reader of declarations and the `requires` parser leave. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/scripts/checks/CheckFolder.mjs, AnswerForm.mjs (all old files of the folder out)
- T/abstraction-review/check-folder.test.mjs, answer-form.test.mjs
- T/abstraction-review/requires-expression.test.mjs and check-declarations.test.mjs (out)
- T/abstraction-review/judgeFileFixture.mjs

## Requirements

- **E13-REQ-07 — Loader and answer form:** WHEN a checks folder is read, the loader shall refuse an unknown key, an unknown field of `sees`, a cycle and more than 3 stages, and a script shall check each answer against its declared form, with each number inside its `of` and `eachOnce` held.

## Invariants & Boundaries

- Binding invariants: `INV-9`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-07 | The files of this story | Loader and answer form holds | Read |

Verify: Read the loader and the answer form against section 1 and their tests.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-25 — by D524 (b), (c) and (g): the loader of E13-REQ-07 reads 1 script for each failure with several checks (story 10.32 of epic test-evaluate-fix), the scale of a question and the 5 slots, which stay empty (story 10.33). What it refuses stays, and an unknown scale joins it. The text above stays as it was written.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
