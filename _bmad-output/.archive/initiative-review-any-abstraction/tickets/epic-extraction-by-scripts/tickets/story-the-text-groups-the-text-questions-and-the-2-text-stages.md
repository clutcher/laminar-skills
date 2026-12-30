---
id: 4
type: story
title: "The text groups, the text questions and the 2 text stages"
parent: epic-extraction-by-scripts
covers: [E14-REQ-14, E14-REQ-15, E14-REQ-16, E14-REQ-17, E14-REQ-18]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1, "13.16"]
refined: true
hitl: false
risk: high
---

# The text groups, the text questions and the 2 text stages

## Description

Story 14.4 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/text/TextGroups.mjs, TextQuestions.mjs, TextCalls.mjs, TextReading.mjs, TextStageStep.mjs (new)
- R/scripts/ask/MessageText.mjs, the labels of the new fields
- R/scripts/ask/CostPlan.mjs

## Requirements

- **E14-REQ-14 — Groups and sentences:** Neighboring sections shall join into text groups of up to about 80 lines, never cut inside a paragraph, a list or a table, and sentences shall be cut and shown by section 5.1 of the architecture, each keeping its lines.
- **E14-REQ-15 — 6 questions:** `TEXT_QUESTIONS` shall hold the 6 questions of the table of section 5.2, each with `ask`, `sees` and `answer` and its stage, on Haiku at low effort, and `AnswerForm.mjs` shall check each answer without a change.
- **E14-REQ-16 — 2 stages:** Stage 2 shall open only where stage 1 is complete, over the names of stage 1 and of the readers; a stage opens at most 500 calls, a missing answer is asked again by the same path, and the answers stand in `extraction/answers/`.
- **E14-REQ-17 — Answers to readings:** Answers shall become the same form that a reader returns by section 5.4; a name that does not stand in its sentence is dropped and listed, and a name with no row, item, statement, rule or relation makes no abstraction.
- **E14-REQ-18 — Cost:** `estimateExtractionCost(callsByStageMap)` shall give the dollars of each text question, at a starting average of $0.001 a call until a paid run measures it.

## Tests to write

- T/text-groups.test.mjs, text-questions.test.mjs, text-reading.test.mjs, text-stages.test.mjs (new)
- T/message-text.test.mjs
- T/cost-plan.test.mjs
- the message of each question holds the text and no word of the question, and an answer with a name that is not in its sentence is dropped and listed; fake answers only

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-14 | Read against the files; the tests run in story 10.1 |
| E14-REQ-15 | Read against the files; the tests run in story 10.1 |
| E14-REQ-16 | Read against the files; the tests run in story 10.1 |
| E14-REQ-17 | Read against the files; the tests run in story 10.1 |
| E14-REQ-18 | Read against the files; the tests run in story 10.1 |

Verify: Done when the modules stand written with their tests and are read against sections 5.1, 5.2, 5.4 and 5.5.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — the agent types of these calls come from the generator of story 13.16, and the question files are story 14.7.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
