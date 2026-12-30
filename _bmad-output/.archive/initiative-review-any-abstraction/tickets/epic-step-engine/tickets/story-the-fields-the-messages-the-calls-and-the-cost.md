---
id: 5
type: story
title: "The fields, the messages, the calls and the cost"
parent: epic-step-engine
covers: [E13-REQ-11, E13-REQ-12]
okrs: []
invariants: [INV-4, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [2, 3, 4]
refined: true
hitl: false
risk: high
---

# The fields, the messages, the calls and the cost

## Description

Building step E (wave 3). What each step sees, how it is printed, which calls a stage holds and what they cost; `ask/ProjectNarrowings.mjs` and `ask/TokenPrices.mjs` move from `plan/` unchanged. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/scripts/ask/Subject.mjs, MessageText.mjs, StageCalls.mjs, CostPlan.mjs, ProjectNarrowings.mjs, TokenPrices.mjs
- R/scripts/plan/ (out)
- tests judge-match, judge-plan, sent-pieces, message-text, cost-plan, project-narrowings, project-narrowing-plan, matchFixture, planFixture under T/abstraction-review/

## Requirements

- **E13-REQ-11 — Fields, messages and calls:** A step shall get exactly the fields of its `sees`, printed by the 3 print rules of the design, a pair below `needs` or partial under `wholeOnly` shall not be asked, narrowings and `--under` shall hold as before, and equal questions shall share 1 call.
- **E13-REQ-12 — Cost plan:** `plan` shall print the calls and dollars of every stage and start nothing, a step with `when` shall count in full, and a stage with more than 500 calls shall be refused.

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-11 | The files of this story | Fields, messages and calls holds | Read |
| E13-REQ-12 | The files of this story | Cost plan holds | Read |

Verify: Read the modules against sections 1 to 2 and their tests.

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
- Decision: 2026-12-24 — story 13.17 takes the question and its heading out of the message and puts the measured averages into the cost plan (D519).
- Decision: 2026-12-25 — by D521 (z): a class gives the questions 2 lists, its public methods and its public fields, and never 1 mixed list; a private member stands in neither. Story 10.30 of epic test-evaluate-fix changes the fields for it.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
