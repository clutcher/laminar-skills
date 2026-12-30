---
type: epic
title: "The extraction by scripts and small questions"
parent: initiative-review-any-abstraction
covers: [CAP-2, CAP-4, CAP-5, CAP-6]
okrs: []
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6, INV-7, INV-9, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# The extraction by scripts and small questions

## Description

Phase 1 rebuilds the extraction of a document by D523, before anything of it is released or run: scripts read each form that has a grammar, small questions with an agent each read the plain text, scripts join only equal names, a stated owner reaches IM2, a check with another limit reaches IM1, and `found.md` shows what was found and what was not read. The extractor agent leaves with no old path beside it. It is written, read by a reviewer and not run (D495).

## Outcome

A document enters the model through readers and text questions that leave nothing out in silence, and a person can correct the readable tree before any finding rests on it.

## Requirements

- **E14-REQ-01 — Form of a reading:** Every reader and the text shall return 1 form, abstractions, relations and unread lines, built and checked by `ReadingBuilder`, as section 3.1 of the architecture gives it.
- **E14-REQ-02 — No silent line:** IF a line of a block is not blank and stands in no abstraction, relation, unread entry or skipped line, THEN `createReading()` shall list it as unread with the reason `the reader does not know this line`.
- **E14-REQ-03 — Registry:** `readBlock` shall take the first reader of `READERS` whose `formWords` holds the form word; with none the block is not read with its reason, a picture with `no reader for pictures yet`; an error of a reader shall drop its reading and list the whole block as not read, and never stop the run. A block with no form word that starts with `@startuml` goes to PlantUML, and no other form is guessed.
- **E14-REQ-04 — Stated parts:** A fence shall keep its first info word in lower case as `formWord`, lines from `@startuml` to `@enduml` outside a fence shall be 1 block, and an image link alone on a line shall be a part of the form `picture`.
- **E14-REQ-05 — Name key:** `createNameKeyOfAThing` shall split camelCase, turn `-`, `_`, spaces and line breaks into 1 space, drop markdown marks and quotes and make all letters small, and change no word.
- **E14-REQ-06 — Version 4:** The abstractions file shall take `owns` as a relation, `furtherStatements`, `checkingTexts` and `possiblePairs`; `AbstractionsCheck` shall check the new texts word for word and drop a pair with a refused side, and a run folder of a code review shall write the new keys as empty lists.
- **E14-REQ-07 — Diagrams:** The Mermaid and the PlantUML reader shall read flowcharts, sequence, state, class, entity and component diagrams and the C4 macros into abstractions and relations by sections 4.1 and 4.2 of the architecture, each row of the table of section 4.2 as written.
- **E14-REQ-08 — Not read:** Each form of the not-read list of section 4.2 shall be listed as not read with its reason, the reader shall never open another file, and a broken block shall lose no line.
- **E14-REQ-09 — 1 model:** Boxes, boundaries and arrows of every diagram shall become a reading through 1 module, `DiagramModel`, and the lines that both languages write alike shall be read by 1 module each.
- **E14-REQ-10 — GraphQL:** The GraphQL reader shall read types, fields, extensions and descriptions by section 4.3 of the architecture through `SourceText`, `findDriver` and `readDeclarations` of the code review, and close the 4 gaps of the driver without a change of it.
- **E14-REQ-11 — SQL:** An own SQL reader shall read tables, columns, foreign keys, checks, added columns and views by section 4.3, keep the comment of a column as its internals, and list every other statement as not read.
- **E14-REQ-12 — Code:** The code reader shall map the form word to a file extension and `readDeclarations` to abstractions by section 4.4; a call inside a method body gives no relation, the block lists `calls inside the code are not read as relations`, and a block with lines and no declaration is not read.
- **E14-REQ-13 — Code review unchanged:** No file of the code review shall change (INV-10).
- **E14-REQ-14 — Groups and sentences:** Neighboring sections shall join into text groups of up to about 80 lines, never cut inside a paragraph, a list or a table, and sentences shall be cut and shown by section 5.1 of the architecture, each keeping its lines.
- **E14-REQ-15 — 6 questions:** `TEXT_QUESTIONS` shall hold the 6 questions of the table of section 5.2, each with `ask`, `sees` and `answer` and its stage, on Haiku at low effort, and `AnswerForm.mjs` shall check each answer without a change.
- **E14-REQ-16 — 2 stages:** Stage 2 shall open only where stage 1 is complete, over the names of stage 1 and of the readers; a stage opens at most 500 calls, a missing answer is asked again by the same path, and the answers stand in `extraction/answers/`.
- **E14-REQ-17 — Answers to readings:** Answers shall become the same form that a reader returns by section 5.4; a name that does not stand in its sentence is dropped and listed, and a name with no row, item, statement, rule or relation makes no abstraction.
- **E14-REQ-18 — Cost:** `estimateExtractionCost(callsByStageMap)` shall give the dollars of each text question, at a starting average of $0.001 a call until a paid run measures it.
- **E14-REQ-19 — Join:** Things with 1 name key shall join by the 4 rules of section 6.2 of the architecture, keep every place and take the spelling of the first place.
- **E14-REQ-20 — Possible pairs:** `listPossiblePairs` shall list the pairs of section 6.3 and never join them.
- **E14-REQ-21 — Enclosing and relations:** The enclosing abstraction shall be set by the 5 rules of section 6.4, a cycle drops the link of the lower rule, relations join by section 6.5, and a write on a column is also a write on its table.
- **E14-REQ-22 — found.md:** `formatFound` shall write `found.md` with the 9 parts of section 7.1 in every run on a document, `NOT READ` saying `nothing` where it is empty.
- **E14-REQ-23 — Coverage and report:** The statuses of a stated part shall be those of section 7.2, `COVERAGE_VERSION` 3 and `REVIEW_RESULT_VERSION` 4, the coverage of a code run takes the same statuses, and the report shall get the section `## Not read` and name `found.md`.
- **E14-REQ-24 — Owners and writers:** `AbstractionFields` shall give `owners`, `isTheOwner` on a writer, the calls to an owner in `asks` and `possiblePairs`, which no step may see, by section 6.6 of the architecture.
- **E14-REQ-25 — IM2 with an owner:** IM2 shall decide by the table of section 6.6, *No 1 abstraction owns the change* stands only in `findSeveralOwners`, and no finding says that nobody owns a change where the text names an owner (D523 f).
- **E14-REQ-26 — Possible pair:** WHERE a finding of IM1 or IM2 stands only while a possible pair is 2 things, it shall become a question to the writer (section 6.3).
- **E14-REQ-27 — Check with another limit:** IM1 shall get `checkingTexts`, `needs` `{ decision: 1 }`, the step `whichTestsContradictIt` beside `whereElseItIsDecided` and the decision of section 6.7; a checking sentence never enters `otherDecisions`, `step.when` gets the fields as its second argument, and an equal check gives nothing.
- **E14-REQ-28 — Question files:** The 6 files of `find-abstractions/`, `which-tests-contradict-it.md` and the changed `who-changes-it-without-the-owner.md` shall hold the texts of sections 5.3, 6.6 and 6.7 of the architecture byte for byte.
- **E14-REQ-29 — Agents:** Each question of the text and of the checks shall stand in 1 place only, its agent file, on Haiku at low effort with no tools, listed in `plugin.json`, with a question of the text in the folder `find-abstractions/`, and edited directly (D519).
- **E14-REQ-30 — No bakery in an eval case:** Before any wording test, a grep of the eval cases shall find no case that uses a bakery, because the question files use it as their example.
- **E14-REQ-31 — 2 new cases:** The eval cases `solution-design-of-a-cheese-shop-delivery` and `prd-of-a-stationery-shop-loyalty-card` shall hold the parts and the expected and forbidden results of the tables of this story, each with `expected-abstractions.md` with the relations, the checking texts, the possible pairs and the not-read lines.
- **E14-REQ-32 — Fresh domain:** Neither new case shall reuse the example of `found.md` or of a question file: toys, bakery, tickets, museum, bicycle, lamps, books, flour.
- **E14-REQ-33 — Present cases:** The expected files of the present cases shall follow sections 6.4, 6.6 and 6.7 of the architecture, as section The present cases of this story lists.
- **E14-REQ-34 — A person reads a flip:** No line of PF1, UP1, IM1 or IM2 shall change from *expected* to *must not appear* or back without a person who reads it.
- **E14-REQ-35 — Held-out part:** The held-out part of a case stays closed to whoever tunes a question (E13-REQ-21).
- **E14-REQ-36 — The flow:** `outline` shall run a reader on each block and open text stage 1, `abstractions --return` shall open stage 2 and then write `abstractions.json`, `found.md`, `coverage.json` and `coverage.md`, and a document with no table, list or sentence opens no stage (section 1 of the architecture).
- **E14-REQ-37 — Registry:** `READERS` shall hold the readers of stories 14.2 and 14.3.
- **E14-REQ-38 — No old path:** The files of section 2.3 of the architecture, the extractor agent and its line of `plugin.json`, and the batches shall be gone, and no old path stands beside the new one (D523).
- **E14-REQ-39 — Skill:** `SKILL.md` shall print the calls and dollars of the text questions with `outline`, repeat the open stage until the `RESULT` object holds no `workflow`, and show the path of `found.md`, its count line and its `NOT READ` list before the cost question, asking nothing about them.
- **E14-REQ-40 — Texts:** No shipped file, rules file or maintainer script shall name the extractor, and `abstraction-model.md` shall allow no enclosing abstraction and drop the sentence that sends every thing without an owner to its heading (section 6.4).
- **E14-REQ-41 — Fake run:** The fake run shall go through both text stages and the registry on the shop text, with 1 table, 1 diagram and 1 SQL block, and the report shall hold the `NOT READ` list.

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **14.1** | The form of a reading, the registry and version 4 of the abstractions file | E14-REQ-01, E14-REQ-02, E14-REQ-03, E14-REQ-04, E14-REQ-05, E14-REQ-06 | INV-4, INV-9, INV-10 | none |
| **14.2** | The readers of Mermaid and PlantUML diagrams | E14-REQ-07, E14-REQ-08, E14-REQ-09 | INV-4, INV-9, INV-10 | none |
| **14.3** | The readers of GraphQL, SQL and code | E14-REQ-10, E14-REQ-11, E14-REQ-12, E14-REQ-13 | INV-4, INV-9, INV-10 | none |
| **14.4** | The text groups, the text questions and the 2 text stages | E14-REQ-14, E14-REQ-15, E14-REQ-16, E14-REQ-17, E14-REQ-18 | INV-4, INV-9, INV-10 | none |
| **14.5** | The join of the readings, the owners, the headings, found.md and the coverage | E14-REQ-19, E14-REQ-20, E14-REQ-21, E14-REQ-22, E14-REQ-23 | INV-4, INV-9, INV-10 | none |
| **14.6** | The owner in IM2 and the check with another limit in IM1 | E14-REQ-24, E14-REQ-25, E14-REQ-26, E14-REQ-27 | INV-4, INV-6, INV-7 | none |
| **14.7** | The question files of the text and of the checks, and their agents | E14-REQ-28, E14-REQ-29, E14-REQ-30 | INV-4, INV-6, INV-7 | none |
| **14.8** | The eval cases of the extraction | E14-REQ-31, E14-REQ-32, E14-REQ-33, E14-REQ-34, E14-REQ-35 | INV-1, INV-2, INV-5, INV-7 | none |
| **14.9** | The extraction joins the run, and the extractor leaves | E14-REQ-36, E14-REQ-37, E14-REQ-38, E14-REQ-39, E14-REQ-40, E14-REQ-41 | INV-4, INV-9, INV-10 | none |

## Done when

- Each story stands written with its tests, each requirement above is read against its files, and a reviewer read the written work; nothing is run (D495).
- No extractor agent, batch or second path of extraction stands in the plugin.

## Boundaries

- Non-goal: a reader of pictures, readers of OpenAPI, JSON Schema, protobuf and Structurizr, a question for names of 1 thing that no script sees, and documents of 1 folder read together; each stands in the backlog.
- Non-goal: a change of the code review (INV-10), an outside library, and any run.
- Order: 14.1 first and alone; then 14.2, 14.3, 14.4 and 14.5 side by side, with 14.6 and 14.8 as soon as a builder is free; then 14.7; then 14.9 last and alone. Stories 14.2 to 14.6 share no file. Script stories go to Sonnet, and stories 14.7 and 14.8 to Opus.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- build specification, local, not published — .workspace/plans/2026-12-24-build-spec-extraction.md
- source — docs/records/decisions.md, D495, D516, D519, D522, D523

## Notes

- Decision: 2026-12-24 — D523: the extraction is rebuilt before phase 2 and replaces the extractor agent; the epic is sliced into 9 stories that each own their files. It replaces the extractor parts of epics 3, 12 and 13.
- Risk: a small question over a group can miss what 2 groups say together, and the first paid measure of phase 2 shows it (story 10.15).
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The last 9 open tickets are done with a note on the record that falls away, and the goal of clean results on documents stands in epic most-findings-of-a-document-are-right.
