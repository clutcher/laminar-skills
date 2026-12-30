---
id: 9
type: story
title: "The extraction joins the run, and the extractor leaves"
parent: epic-extraction-by-scripts
covers: [E14-REQ-36, E14-REQ-37, E14-REQ-38, E14-REQ-39, E14-REQ-40, E14-REQ-41]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2, 3, 4, 5, 6, 7]
refined: true
hitl: false
risk: high
---

# The extraction joins the run, and the extractor leaves

## Description

Story 14.9 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/readers/ReaderRegistry.mjs, OutlineStep.mjs, DocumentOutline.mjs, HeadingLookup.mjs, DocumentAbstractions.mjs, DocumentAbstractionsStep.mjs
- R/scripts/cli/FirstCommands.mjs, LaterCommands.mjs
- gone: ExtractionCalls.mjs, ExtractorReturnSchema.mjs, ExtractedAbstractions.mjs, ExtractedAbstractionTree.mjs, RelationEnds.mjs, plugins/laminar/agents/abstraction-review/extractor.md; `joinPlaces` and `joinStatedTexts` move into D/join/ThingJoin.mjs
- R/SKILL.md, reference.md, abstraction-model.md
- plugins/laminar/evals/stage-costs-of-a-run.mjs, grade-document.mjs, which read the stage of a text call from its label `text/<question> <group>`
- .claude/rules/agent-bodies.md section 17, .claude/rules/review-scripts.md, .claude/maintainer-settings.json, ruled-sentences.md and vocabulary.md under .claude/skills/run-checklist/data/, bodyForm.mjs, JudgeBodyFixture.mjs, CheckFolderFixture.mjs, the skill run-eval and the README of the evals
- .claude/skills/run-checklist/scripts/fake-run/ask-fake-shop.mjs, which loses `EXTRACTOR_RETURN` and answers the labels `text/...` from the numbered lines, ask-fake-run.mjs and workflow-fake-run.mjs, which expect 2 text stages

## Requirements

- **E14-REQ-36 — The flow:** `outline` shall run a reader on each block and open text stage 1, `abstractions --return` shall open stage 2 and then write `abstractions.json`, `found.md`, `coverage.json` and `coverage.md`, and a document with no table, list or sentence opens no stage (section 1 of the architecture).
- **E14-REQ-37 — Registry:** `READERS` shall hold the readers of stories 14.2 and 14.3.
- **E14-REQ-38 — No old path:** The files of section 2.3 of the architecture, the extractor agent and its line of `plugin.json`, and the batches shall be gone, and no old path stands beside the new one (D523).
- **E14-REQ-39 — Skill:** `SKILL.md` shall print the calls and dollars of the text questions with `outline`, repeat the open stage until the `RESULT` object holds no `workflow`, and show the path of `found.md`, its count line and its `NOT READ` list before the cost question, asking nothing about them.
- **E14-REQ-40 — Texts:** No shipped file, rules file or maintainer script shall name the extractor, and `abstraction-model.md` shall allow no enclosing abstraction and drop the sentence that sends every thing without an owner to its heading (section 6.4).
- **E14-REQ-41 — Fake run:** The fake run shall go through both text stages and the registry on the shop text, with 1 table, 1 diagram and 1 SQL block, and the report shall hold the `NOT READ` list.

## Tests to write

- T/document-abstractions.test.mjs, document-extract-steps.test.mjs, documentExtractFixture.mjs, written again
- T/document-outline.test.mjs without its batch cases; T/document-schema.test.mjs goes
- T/document-grade.test.mjs, stage-files.test.mjs, change-marks.test.mjs
- the fake run

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-36 | Read against the files; the tests run in story 10.1 |
| E14-REQ-37 | Read against the files; the tests run in story 10.1 |
| E14-REQ-38 | Read against the files; the tests run in story 10.1 |
| E14-REQ-39 | Read against the files; the tests run in story 10.1 |
| E14-REQ-40 | Read against the files; the tests run in story 10.1 |
| E14-REQ-41 | Read against the files; the tests run in story 10.1 |

Verify: Done when the readers and the text run behind the 5 commands, the files of the extractor are gone, a search for `extractor` outside the records and the code review finds nothing, and the skill files are read against sections 1 and 2.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — this story is last and alone, because it alone joins the other stories. `SKILL.md`, `reference.md` and `abstraction-model.md` are shipped prose and go to an Opus builder after the scripts of this story stand written.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
