---
id: 8
type: story
title: "The results and the report of the step engine"
parent: epic-step-engine
covers: [E13-REQ-15, E13-REQ-16]
okrs: []
invariants: [INV-4, INV-5, INV-6]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: high
---

# The results and the report of the step engine

## Description

Building step H (wave 4). The script decides each result, joins the findings of 1 problem and renders the report. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/scripts/results/CheckResults.mjs, JoinedFindings.mjs (JudgeAnswers, AnswerChecks, JudgeResults, JudgeReturnFiles, JudgeOfTheResult, WhyChecks, PlaceChecks, DropReason out)
- R/scripts/render/
- tests results, render, resultsFixture; answer-checks out, under T/abstraction-review/

## Requirements

- **E13-REQ-15 — Results:** `results` shall run `decide`, list a check with an unanswered step as not judged and never as a pass, give 1 finding for 1 problem across checks, join the findings of a check with `joinsFindings`, and write `results.json`, `findings.json` with the new key `joinedAbstractionIds`, and `report.md`.
- **E13-REQ-16 — Report lines:** Each finding shall name the failure, the abstraction with its path, 1 sentence and the source lines that the script copies by number, decided findings shall match the id or a joined id, and the report shall keep the line that says what blocks (D516 e).

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-5`, `INV-6`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-15 | The files of this story | Results holds | Read |
| E13-REQ-16 | The files of this story | Report lines holds | Read |

Verify: Read the modules against sections 1, 2 and 6 and their tests.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- Decision: 2026-12-24 — the line on what blocks (D516 e) stays in the report, where the design is silent. The report shows the `question` of each check, which is the book's question.
- Decision: 2026-12-25 — by D522: no finding of any check blocks and none carries a severity, so the last clause of E13-REQ-16 is void. The key `blocks` and the line of the report on what blocks are removed.
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
