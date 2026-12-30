---
id: 4
type: story
title: "The passing of the stages, and the extraction"
parent: epic-step-engine
covers: [E13-REQ-08, E13-REQ-09, E13-REQ-10]
okrs: []
invariants: [INV-3, INV-4, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: high
---

# The passing of the stages, and the extraction

## Description

Building step D (wave 2). Stage files, the answer folder, the source hashes and the workflows, with the extraction run the same way. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/scripts/ask/StageFiles.mjs, AnswerFolder.mjs, SourceHashes.mjs
- R/scripts/extract/document/
- plugins/laminar/workflows/abstraction-review-*.js (new `abstraction-review-ask.js`)
- tests of these, document-schema.test.mjs, document-extract-steps.test.mjs, documentExtractFixture.mjs under T/abstraction-review/

## Requirements

- **E13-REQ-08 — Stage files:** The calls of a stage shall be written to a stage file that 1 thin workflow runs, so the session passes only paths and types no message and no answer, and 1 module alone shall write the stage file and read the return.
- **E13-REQ-09 — Answers and sources:** Each answer shall be saved under its call hash, which is taken from the message, the answer form, the model, the effort and the text of the agent file of the question, and `plan`, `next` and `results` shall stop where the hash of a source differs.
- **E13-REQ-10 — Extraction through stages:** The extraction shall run as a stage file through the same workflow, with the extractor schema in a script.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-08 | The files of this story | Stage files holds | Read |
| E13-REQ-09 | The files of this story | Answers and sources holds | Read |
| E13-REQ-10 | The files of this story | Extraction through stages holds | Read |

Verify: Read the modules and the workflows against section 2 and their tests.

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
- Decision: 2026-12-24 — the agent file in the call hash is the one of the question since the changed D519 (story 13.17).
- Decision: 2026-12-24 — D523 replaces the extraction of this story: the text stages of story 14.4 take the place of the extract stage and its schema. The stage files and the workflow stay.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
