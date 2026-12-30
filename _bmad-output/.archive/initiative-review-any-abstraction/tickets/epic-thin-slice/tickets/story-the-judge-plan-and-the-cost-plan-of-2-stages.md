---
id: 22
type: story
title: "The judge plan and the cost plan of 2 stages"
parent: epic-thin-slice
covers: [E01-REQ-09, E01-REQ-31, E01-REQ-32]
okrs: []
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The judge plan and the cost plan of 2 stages

## Description

Step 5 of the order of work, second part: the judge plan with 1 call per pair and its message files, and the cost plan of the extract and judge stages with the starting averages of Haiku, with the copied price rows kept equal to the table of the code review by a test.

## Requirements

- **E01-REQ-09 — Cost plan of 2 stages:** The cost plan shall count the extract and judge stages with the starting averages of Haiku, name each source of an average in a comment, and say filtered only where a filter was passed.
- **E01-REQ-31 — Judge plan:** The judge plan shall hold 1 call per pair with its message file, no leaf grouping (D498), version 2 and the fingerprint of the run; it shall read the model and effort of each call from the agent file and refuse to run before the coverage files exist.
- **E01-REQ-32 — Price rows:** The copied price rows of the cost plan shall equal the table of the code review, and a test shall keep them equal (AD-1).

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not change: the price table of the code review.
- Fixed by a ruling: no leaf grouping (D498); the run plan alone sets the model and effort of each call (D498, AD-18); each paid run compares its plan with its measured cost and stops at 2 times its estimate (D510).
- Fixed by the architecture: `JudgePlan`, `JudgePlanFiles` and `JudgePlanStop` are slimmed to 1 call per pair with `messages/` and version 2; `CostPlan` to 2 stages; `TokenPrices` is kept; the starting averages are estimates with their source named in a comment (AD-17).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-31 | The plan files | 1 call per pair, no leaf grouping, the model and effort read from the agent file | Read |
| E01-REQ-09 | The cost plan | 2 stages, the Haiku starting averages with their source, filtered only on a filter | Read |
| E01-REQ-32 | The price rows test | The copied rows equal the table of the code review | Read of the test |

Verify: Read the plan and cost scripts and their tests against AD-8, AD-17 and AD-18; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-8, AD-17, AD-18
- source — docs/records/decisions.md, D498, D510

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - cli LaterCommands, SaveCommands and WorkflowArgs still use old signatures and --items-under (6.4)
  - evals/stage-costs-of-a-run.mjs still names Stage.REFUTE/VERIFY and grade-document imports Stage (7.28)
  - project-narrowings.test, project-narrowing-plan.test and merge.test import readRecordsOfTheJudgeBodies (3.7, 7.26)
  - delete gardenShopFixture and the old items fixture when the last importer is gone
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces the judge plan and the cost plan. The text above stays as the record of what was written.
- 2026-12-30 — Dropped: D519 replaces the judge plan of 1 call for each pair with checks of small steps, so the judge plan and cost plan of 2 stages are gone.
