---
id: 1
type: story
title: "The form of a reading, the registry and version 4 of the abstractions file"
parent: epic-extraction-by-scripts
covers: [E14-REQ-01, E14-REQ-02, E14-REQ-03, E14-REQ-04, E14-REQ-05, E14-REQ-06]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The form of a reading, the registry and version 4 of the abstractions file

## Description

Story 14.1 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/reading/Reading.mjs (new)
- D/readers/ReaderRegistry.mjs (new), with an empty list of readers
- D/join/NameKey.mjs (new)
- D/StatedParts.mjs
- R/scripts/abstractions/Abstraction.mjs, AbstractionsFileForm.mjs, AbstractionsCheck.mjs
- the step for a run folder of the code review under D/code-run/
- the vocabulary rows of the new words, before any other shipped file uses them

## Requirements

- **E14-REQ-01 — Form of a reading:** Every reader and the text shall return 1 form, abstractions, relations and unread lines, built and checked by `ReadingBuilder`, as section 3.1 of the architecture gives it.
- **E14-REQ-02 — No silent line:** IF a line of a block is not blank and stands in no abstraction, relation, unread entry or skipped line, THEN `createReading()` shall list it as unread with the reason `the reader does not know this line`.
- **E14-REQ-03 — Registry:** `readBlock` shall take the first reader of `READERS` whose `formWords` holds the form word; with none the block is not read with its reason, a picture with `no reader for pictures yet`; an error of a reader shall drop its reading and list the whole block as not read, and never stop the run. A block with no form word that starts with `@startuml` goes to PlantUML, and no other form is guessed.
- **E14-REQ-04 — Stated parts:** A fence shall keep its first info word in lower case as `formWord`, lines from `@startuml` to `@enduml` outside a fence shall be 1 block, and an image link alone on a line shall be a part of the form `picture`.
- **E14-REQ-05 — Name key:** `createNameKeyOfAThing` shall split camelCase, turn `-`, `_`, spaces and line breaks into 1 space, drop markdown marks and quotes and make all letters small, and change no word.
- **E14-REQ-06 — Version 4:** The abstractions file shall take `owns` as a relation, `furtherStatements`, `checkingTexts` and `possiblePairs`; `AbstractionsCheck` shall check the new texts word for word and drop a pair with a refused side, and a run folder of a code review shall write the new keys as empty lists.

## Tests to write

- T/reading.test.mjs (new)
- T/reader-registry.test.mjs (new)
- T/name-key.test.mjs (new)
- T/abstractions-file-form.test.mjs
- the stated-part cases of T/document-outline.test.mjs

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-01 | Read against the files; the tests run in story 10.1 |
| E14-REQ-02 | Read against the files; the tests run in story 10.1 |
| E14-REQ-03 | Read against the files; the tests run in story 10.1 |
| E14-REQ-04 | Read against the files; the tests run in story 10.1 |
| E14-REQ-05 | Read against the files; the tests run in story 10.1 |
| E14-REQ-06 | Read against the files; the tests run in story 10.1 |

Verify: Done when the form, the registry, the name key, the stated parts and version 4 stand written with their tests, and each requirement is read against its files.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — this story lands alone and first, because every other story of the epic rests on the form of a reading and on version 4; no other story of the epic edits the registry but 14.9.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
