---
id: 5
type: story
title: "The join of the readings, the owners, the headings, found.md and the coverage"
parent: epic-extraction-by-scripts
covers: [E14-REQ-19, E14-REQ-20, E14-REQ-21, E14-REQ-22, E14-REQ-23]
okrs: []
invariants: [INV-4, INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: high
---

# The join of the readings, the owners, the headings, found.md and the coverage

## Description

Story 14.5 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- D/join/ThingJoin.mjs, PossiblePairs.mjs, EnclosingAbstractions.mjs, RelationJoin.mjs (new)
- D/found/FoundText.mjs (new)
- D/CoverageReport.mjs
- R/scripts/render/ReviewResult.mjs, ReportText.mjs

## Requirements

- **E14-REQ-19 — Join:** Things with 1 name key shall join by the 4 rules of section 6.2 of the architecture, keep every place and take the spelling of the first place.
- **E14-REQ-20 — Possible pairs:** `listPossiblePairs` shall list the pairs of section 6.3 and never join them.
- **E14-REQ-21 — Enclosing and relations:** The enclosing abstraction shall be set by the 5 rules of section 6.4, a cycle drops the link of the lower rule, relations join by section 6.5, and a write on a column is also a write on its table.
- **E14-REQ-22 — found.md:** `formatFound` shall write `found.md` with the 9 parts of section 7.1 in every run on a document, `NOT READ` saying `nothing` where it is empty.
- **E14-REQ-23 — Coverage and report:** The statuses of a stated part shall be those of section 7.2, `COVERAGE_VERSION` 3 and `REVIEW_RESULT_VERSION` 4, the coverage of a code run takes the same statuses, and the report shall get the section `## Not read` and name `found.md`.

## Tests to write

- T/thing-join.test.mjs, possible-pairs.test.mjs, enclosing-abstractions.test.mjs, relation-join.test.mjs, found-text.test.mjs (new)
- T/coverage-report.test.mjs
- T/render.test.mjs
- the pair rule, the 2 *status* columns of 2 tables, a cycle, and the worked example as the first test of `found-text.test.mjs`: the example of section 7 of the local design report `.workspace/reports/2026-12-24-winston-extraction-design-2.md`, with 1 change, the box *Parcel job* has a row in a table and so stands under *Services*, written into the test in full

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-9`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-19 | Read against the files; the tests run in story 10.1 |
| E14-REQ-20 | Read against the files; the tests run in story 10.1 |
| E14-REQ-21 | Read against the files; the tests run in story 10.1 |
| E14-REQ-22 | Read against the files; the tests run in story 10.1 |
| E14-REQ-23 | Read against the files; the tests run in story 10.1 |

Verify: Done when the join, the pairs, the enclosing abstraction, the relations, `found.md`, the coverage and the report stand written with their tests and are read against sections 6 and 7.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — names that may be 1 thing are listed and never joined by a guess (D523 c).
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
