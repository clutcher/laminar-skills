---
id: 2
type: story
title: "The check files, the question files and the answering agent"
parent: epic-step-engine
covers: [E13-REQ-03, E13-REQ-04, E13-REQ-05, E13-REQ-06]
okrs: []
invariants: [INV-5, INV-6, INV-7, INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: high
---

# The check files, the question files and the answering agent

## Description

Building step B (wave 2). The 4 checks as declarations of steps, their 6 questions and the first answering agent, by sections 1, 3 and 4 of the design. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/analyse-abstractions/prediction-failure/PF1.mjs, R/analyse-abstractions/unnamed-part-failure/UP1.mjs, R/analyse-abstractions/incomplete-mental-model/IM1.mjs, R/analyse-abstractions/incomplete-mental-model/IM2.mjs
- R/analyse-abstractions/prediction-failure/what-the-name-predicts.md, R/analyse-abstractions/prediction-failure/what-the-name-does-not-predict.md, R/analyse-abstractions/unnamed-part-failure/what-each-is-for.md, R/analyse-abstractions/unnamed-part-failure/which-belong-to-the-same-part.md, R/analyse-abstractions/incomplete-mental-model/where-else-it-is-decided.md, R/analyse-abstractions/incomplete-mental-model/who-writes-the-same-data.md
- plugins/laminar/agents/abstraction-review/answerer.md (deleted by story 13.17)
- T/abstraction-review/checks.test.mjs (new, the 4 `decide` functions)

## Requirements

- **E13-REQ-03 — Check files:** Each of the checks PF1, UP1, IM1 and IM2 shall be 1 JavaScript file under `R/analyse-abstractions/` with a plain object of its steps, what each step sees, the form of each answer, `needs` and 1 function `decide` that returns nothing for pass, `{ why, cites }` for a finding or `{ consider, cites }` for a question to the writer (D522), and it shall import nothing from the engine.
- **E13-REQ-04 — Question files:** Each of the 6 questions of this story (story 13.14 adds 4) shall be 1 markdown file under `R/analyse-abstractions/` whose first line is its question, and an agent of its own on Haiku at low effort with no tools shall answer it (story 13.16).
- **E13-REQ-05 — UP1 by 1 choice:** UP1 shall first ask which 1 choice the list of inner abstractions makes and what each is for in the terms of that choice, then which are for the same part, so that a lone detail beside other parts is a finding (D520).
- **E13-REQ-06 — PF1 blind prediction:** PF1 shall ask what the name alone predicts in a step that does not see the internals, and compare the internals with that answer in a later step.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-7`, `INV-8`, `INV-9`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-03 | The files of this story | Check files holds | Read |
| E13-REQ-04 | The files of this story | Question files holds, and the agents by story 13.16 | Read |
| E13-REQ-05 | The files of this story | UP1 by 1 choice holds | Read |
| E13-REQ-06 | The files of this story | PF1 blind prediction holds | Read |

Verify: Read each check file and question file against sections 1 and 3 of the design, byte for byte.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- Decision: 2026-12-24 — where 1 member is the part, the sentence of UP1 is a diagnosis, "<details> are details of <the part itself>, which stands beside them.", and proposes no move (INV-6).
- Decision: 2026-12-24 — the `question` of a check is the book's question, shown in the report; the first lines of the question files are the review's own, and the guide holds both.
- Decision: 2026-12-24 — D518 (a) is met: `choice`, the purposes and the groups are the reason, written before the script decides.
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — the changed D519 gives each question an agent of its own; stories 13.16 and 13.17 replace the 1 answering agent that this story wrote.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- Decision: 2026-12-25 — by D524 (a), (b) and (d): 1 script stands for each failure and holds its checks, and an id names 1 question and no longer a check of several. Story 10.32 of epic test-evaluate-fix makes `PF.mjs`, `UP.mjs` and `IM.mjs` from the 1 file for each check of E13-REQ-03, and story 10.34 gives the ids. The text above stays as it was written.
- 2026-12-30 — Dropped: by D519 the agent file is the only place of a question, and by D524 (a) and (b) 1 script stands for each failure, so the check files, the question files and the 1 answering agent are gone.
