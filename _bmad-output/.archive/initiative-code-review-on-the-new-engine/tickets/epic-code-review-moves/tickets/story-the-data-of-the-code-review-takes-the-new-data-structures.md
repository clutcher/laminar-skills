---
id: 1
type: story
title: "The code review writes its abstractions in the new form"
parent: epic-code-review-moves
covers: [E02-REQ-01, E02-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: ['1.4']
refined: false
hitl: false
risk: high
---

# The code review writes its abstractions in the new form

## Description

This is the first part of the data stage of the move. The code review keeps its present engine, and its abstractions take the form of the new engine. The fields that nobody reads after the file is written go first, because the rest is then smaller. In this story, E02-REQ-01 holds for the abstractions.

## Requirements

The story has steps 9 and 10 of section 9 of the architecture. Step 9 lands first, in commits of its own, and step 10 starts when its proof is done. Step 10 ends with the parts 10a to 10g, in that order of work. The groups of fields go to story 15 and the form check to story 14, with the rest of the pass (D524 (zz)).

Both steps:

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its data in the new data structures.
- **E02-REQ-02 — Proof of the data stage:** WHEN the data stage is compared with the stored runs, the code review shall give equal messages and an equal report.
- **REQ-06 — Unequal:** IF a message or a report differs from the stored one or from the new baseline of story 1.5, THEN the change shall not land (INV-1).

Step 9, leave out what nobody reads. Files: the extract step under `plugins/laminar/skills/review/scripts/code/extract/`, `review/prepare/abstractions/ReviewTree.mjs` and the writer `review/prepare/abstractions/ReviewAbstractionsFile.mjs`.

- **REQ-01 — Unread fields:** WHEN neither the prepare step nor a later script needs a field from the file, the file shall not hold it.
- **REQ-08 — Still read before:** WHERE a step before the write reads such a field, such as the prepare step for a judge file, it shall still have it.

Step 10, write the abstraction. Files by section 9: the writer `ReviewAbstractionsFile.mjs`; the reader `review/scripts/abstractions/ReviewedAbstractions.mjs`; `EnclosingAbstractions.mjs` beside the writer; `runReview.mjs`, `storedAbstractions.mjs` and `DecidedResults.mjs`; in `design` `carryShapeDecisions.mjs`, `finishModel.mjs` and `checkDesign.mjs`; in `run-eval` the truth check, `stored-review-abstractions.mjs`, `test-judges/CodeRunConversion.mjs`, `convert-stored-run.mjs`, `eval-merge-render-compare.mjs` and the fake run; the vocabulary, `reference.md`, `design-checks.md` and the consumer contract. The builders, the extract step, `ReviewTree.mjs` and `code-run/` do not change.

- **REQ-02 — Abstraction:** Each abstraction shall hold its scale, its parts, its places and the id of its enclosing abstraction, and no list and no copy of its inner abstractions.
- **REQ-09 — Order:** The list of abstractions shall keep the order in which its writer sets it, and no reader shall sort it. The reader shall take the order of today, which is the order of the messages, from `judgeInputs` and never from the list of abstractions.
- **REQ-10 — Shown name:** An abstraction shall hold `shownName` only where the shown name is not the one that the rule of section 2 of the architecture builds, and also where the link does not give the enclosing name that the text of today shows.
- **REQ-17 — Places and sources:** WHEN 10e is built, `namePlace` shall be the line in which the name stands, the file shall hold `sources` with `sourceRoot`, and the writer shall make the listing of the folders as a source, by the rules below the table of *Step 10 in 9 parts*.
- **REQ-18 — Folder of a folder:** WHEN 10g is built, the enclosing abstraction of a folder shall be the nearest folder above it, with context records for the folders between.
- **REQ-19 — Namespace, top and system:** A namespace shall have no scale, the folder at the top of the repository shall have the name `.`, and a folder directly in a system shall have no enclosing id.
- **REQ-03 — System:** A deployable service shall have the scale `system`, and the word application shall stay in the reports and in the option for the scales.
- **REQ-04 — Context:** WHERE the enclosing type of an item is not a record of the file, the file shall hold a record for it with the review scope `context only`, and no judge shall judge it. A type that is a record of the file, and the name of a file, a method or a variable, shall get no context record.
- **REQ-05 — Skill `design`:** In the skill `design` only `carryShapeDecisions.mjs`, `finishModel.mjs` and `checkDesign.mjs` shall change, for the folder of an earlier run.
- **REQ-11 — Readers:** The merge, the render step, the prepare step and `code-run/` shall get the new form through 1 common reader, and the files that read an abstraction there shall not change.
- **REQ-13 — Truth check:** The truth check of section 9 shall read the new file alone and stop on a false link, and each of its 3 exceptions shall be listed with its count.
- **REQ-14 — Unknown word:** IF a caller asks the reader for a word that it does not know, or copies an item, THEN the run shall stop, in every run and not only in a test.
- **REQ-15 — Old words:** The reader shall hold as data the table of the old words with the step that ends each one, and a test shall compare it with its getters and with the files that read each word.
- **REQ-16 — Folder of an earlier run:** IF a command runs on its own run folder of an earlier form, THEN it shall stop before it writes or asks anything and name the prepare command. WHERE the render step or a script of `design` reads such a folder, no decision of a user shall be lost because the folder is old, and none shall apply to code that it cannot confirm, by section 9 of the architecture.
- **REQ-12 — Converter:** WHEN the stored files of a code review run change their form, the converter shall hand the stored file and its code graph to the writer of the plugin, the comparisons of merge and render shall convert the copy that they run on, and the converter shall not ship with the plugin.
- **REQ-07 — Classes of the code graph:** The classes `Abstraction`, `Relation` and `AbstractionChange` of the code graph and the records of the same names shall both stay, and a file that needs both shall import the words of the graph under names that end in `OfTheGraph`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the engine, the agents, the wording and the flow of the code review.
- Not in this story: the change as a record of its own, the enrichments and the findings, which are the packages of stories 15, 16 and 18.

## Verification

`compare-prepare.mjs`, `compare-io-messages.mjs`, `eval-merge-render-compare.mjs` and `compare-engine.mjs` are the commands of story 1.5, in section 3 of `stored-run-comparisons.md` of the skill `run-eval`. The prepare step from the fixtures is section 6 there; it makes git repositories, so the main session runs it and no subagent. The baselines are written with the code before the first change. Each part of step 10 has its own proof in the table of section 9.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Step 9: REQ-01 | Each field that leaves the file | No script of the plugin, the design skill, the converter, the graders or `run-eval` reads it after the write | Search and script tests, at no model cost |
| Step 9: REQ-08, REQ-06, E02-REQ-02 | The prepare step from the fixtures, before and after | 0 differences in the judge files with their 2,312 slices, the screen files and the prepare results | Section 6 of `stored-run-comparisons.md`, at no model cost |
| Step 9: REQ-06 | The stored runs | 0 differences | The 4 commands of story 1.5, at no model cost |
| Each part of step 10: E02-REQ-02, REQ-06 | The stored runs, the shape runs, the document runs, the code runs and the fixtures | 0 differences in messages, reports and extraction | The 4 commands of story 1.5, `compare-prepare.mjs`, `compare-extraction.mjs`, the messages of the judges and of the second look, and section 6, at no model cost |
| REQ-11 and each part of step 10 | Each stored file in the old and in the new form | Every word of every item is equal | The reader check |
| E02-REQ-01, REQ-02, REQ-09, REQ-10 | The records of each part, with each field left out in turn | Only `namePlace` changes nothing and the order is as written | The knock-out test |
| REQ-03, REQ-04 | A deployable service, a type as context and a type that is a record | The scale `system`, 1 context record and none for the record | Script tests and the truth check |
| REQ-13, from 10g on | Every stored file and planted files | 0 false links beside the listed exceptions | The truth check |
| REQ-14, REQ-15 | An unknown word, a copy of an item and the table | The run stops, and the table matches its readers | Script tests |
| REQ-05, REQ-16 | A folder of an earlier run, with decisions | A command stops; the render step and `design` keep each decision, and 1 line names one that no fingerprint and no expiry guards | Script tests |
| REQ-12 | 1 stored code review run | Converted to the new form, and the comparisons read it | Script tests, at no model cost |
| REQ-07 | The file that needs both sides | Both sides stay, with the imports named | Read |
| Each commit | The tests of the changed skills and the checklist | Pass | Script tests, at no model cost |
| REQ-09, REQ-17, REQ-18 | A local value, a folder between 2 changed ones and each stored file | The line of the name, the listing as a source, the nearest folder as enclosing, and the order of today | Script tests, the knock-out test and the reader check |
| REQ-19 | A namespace, the folder at the top and a folder directly in a system | No scale, the name `.` and no enclosing id | Script tests, at no model cost |

Verify: Done when, after step 9 and after each of the parts 10a to 10g, the commands of story 1.5 show 0 differences from the stored files and each part has passed its own proof of section 9 of the architecture, and the prepare step from the fixtures shows 0 differences.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 2, 9 and 10, steps 9 and 10
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Decision: 2026-12-27 — REQ-03 is the only place of the requirement that a deployable service has the scale `system`. Story 1.6 held it too, and no script of the engine names a deployable service before the code review writes its records.
- Decision: 2026-12-27 — this story held the whole data stage. It keeps the abstractions, and stories 2.4 to 2.7 hold the rest.
- Decision: 2026-12-28 — the story ends with 10g, and stories 14 to 19 of this epic take the rest in 1 pass (D524 (zz)).
- The vocabulary rows of system, application and scales run say today that an application is no system. They change with REQ-03.
- The unread fields need the comparison from the fixtures, because the stored file is written after them.
- Decision: 2026-12-28 — the design of step 10 is final after a critic: sections 2, 9 and 10 of the architecture as of 87ed1d1f settle each question that was open on step 10.
- Decision: 2026-12-28 — REQ-07: the ruling is given in the architecture, and the 2 sides stay.
- Decision: 2026-12-28 — step 9: 4 fields and 3 counts leave the file, and 14 other fields stay, because the prepare step reads its own file from 10a on. Section 9 of the architecture names them.
- Decision: 2026-12-28 — the story is in progress since that day. Step 9 is landed as 786f6396. 10a to 10c are landed on the local main branch, tip d6de1426, with a clean checklist of 7,796 tests; 10d and 10e are built and reviewed, with repairs in work, as reported.
- Decision: 2026-12-28 — for a folder of an earlier run: no decision of a user is lost because the folder is old, and none applies to code that it cannot confirm.
- 2026-12-30: left open. Missing: a record that the commands of story 1.5 show 0 differences after each of the parts 10d to 10g. The report of the builder of 10f shows 1 of 12 document extractions different, and the report of 10g names no comparison (both local, not published). The proof of story 2.11 shows the end state of the pass, not each part.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-judges-become-small-questions/story 8.2.
