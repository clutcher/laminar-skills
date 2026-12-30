---
id: 3
type: story
title: "The readers of GraphQL, SQL and code"
parent: epic-extraction-by-scripts
covers: [E14-REQ-10, E14-REQ-11, E14-REQ-12, E14-REQ-13]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# The readers of GraphQL, SQL and code

## Description

Story 14.3 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/readers/schemas/GraphQLReader.mjs, SqlReader.mjs, SqlStatements.mjs (new)
- D/readers/code/CodeReader.mjs (new)

## Requirements

- **E14-REQ-10 — GraphQL:** The GraphQL reader shall read types, fields, extensions and descriptions by section 4.3 of the architecture through `SourceText`, `findDriver` and `readDeclarations` of the code review, and close the 4 gaps of the driver without a change of it.
- **E14-REQ-11 — SQL:** An own SQL reader shall read tables, columns, foreign keys, checks, added columns and views by section 4.3, keep the comment of a column as its internals, and list every other statement as not read.
- **E14-REQ-12 — Code:** The code reader shall map the form word to a file extension and `readDeclarations` to abstractions by section 4.4; a call inside a method body gives no relation, the block lists `calls inside the code are not read as relations`, and a block with lines and no declaration is not read.
- **E14-REQ-13 — Code review unchanged:** No file of the code review shall change (INV-10).

## Tests to write

- T/graphql-reader.test.mjs (new)
- T/sql-reader.test.mjs (new)
- T/code-reader.test.mjs (new)
- each row of the table of section 4.3 is 1 test, each not-read case 1 test, and 1 test per reader gives a broken block that loses no line

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-10 | Read against the files; the tests run in story 10.1 |
| E14-REQ-11 | Read against the files; the tests run in story 10.1 |
| E14-REQ-12 | Read against the files; the tests run in story 10.1 |
| E14-REQ-13 | Read against the files; the tests run in story 10.1 |

Verify: Done when each row and each not-read case has its test, the readers are read against sections 4.3 and 4.4, and no file of the code review changed.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — SQL gets its own reader, because the code review reads only heads of SQL (D523).
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
