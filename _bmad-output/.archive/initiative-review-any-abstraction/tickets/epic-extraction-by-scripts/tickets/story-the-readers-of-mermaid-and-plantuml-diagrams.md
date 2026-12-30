---
id: 2
type: story
title: "The readers of Mermaid and PlantUML diagrams"
parent: epic-extraction-by-scripts
covers: [E14-REQ-07, E14-REQ-08, E14-REQ-09]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# The readers of Mermaid and PlantUML diagrams

## Description

Story 14.2 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/readers/diagrams/DiagramModel.mjs, C4Macros.mjs, SequenceLines.mjs, StateLines.mjs, ClassLines.mjs (new)
- D/readers/diagrams/MermaidReader.mjs, MermaidFlowchart.mjs, MermaidEntities.mjs (new)
- D/readers/diagrams/PlantUmlReader.mjs, PlantUmlComponents.mjs (new)

## Requirements

- **E14-REQ-07 — Diagrams:** The Mermaid and the PlantUML reader shall read flowcharts, sequence, state, class, entity and component diagrams and the C4 macros into abstractions and relations by sections 4.1 and 4.2 of the architecture, each row of the table of section 4.2 as written.
- **E14-REQ-08 — Not read:** Each form of the not-read list of section 4.2 shall be listed as not read with its reason, the reader shall never open another file, and a broken block shall lose no line.
- **E14-REQ-09 — 1 model:** Boxes, boundaries and arrows of every diagram shall become a reading through 1 module, `DiagramModel`, and the lines that both languages write alike shall be read by 1 module each.

## Tests to write

- T/diagram-model.test.mjs (new)
- T/mermaid-reader.test.mjs (new)
- T/plantuml-reader.test.mjs (new)
- each row of the tables of section 4 of these forms is 1 test, each entry of the not-read list 1 test, and 1 test per reader gives a broken block; a test holds its block as an array of lines

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-07 | Read against the files; the tests run in story 10.1 |
| E14-REQ-08 | Read against the files; the tests run in story 10.1 |
| E14-REQ-09 | Read against the files; the tests run in story 10.1 |

Verify: Done when each row and each not-read entry has its test, and the readers are read against sections 4.1 and 4.2.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — the readers are new modules behind the interface of story 14.1 and take no outside library (D523); they do not enter `READERS` here, so stories 14.2 and 14.3 never edit the registry.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
