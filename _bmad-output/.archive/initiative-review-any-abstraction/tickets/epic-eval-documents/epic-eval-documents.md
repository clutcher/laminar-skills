---
type: epic
title: "Fictional documents grade the review"
parent: initiative-review-any-abstraction
covers: [CAP-5]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# Fictional documents grade the review

## Description

Phase 1 writes the eval documents and the files that the grade and the 3 runs of epic E09 read, for the smaller engine, and writes only (D495). The fictional documents of the first pass stay: a planted failure in each part form, 1 planted table-name failure, the forms the book calls simple and 1 plan outside software. This epic adds the expected and forbidden lines in the form of the 4 checks, the list of expected abstractions of each document, the extraction measure and the flip measure as scripts of the skill `run-eval`, and the rule of the frozen abstractions file that the flip measure reads (D508).

## Outcome

Each eval document has its expected and forbidden lines for PF1, UP1, IM1 and IM2, its expected abstractions, and the scripts that measure the extraction and the flips at no model cost.

## Requirements

- **E04-REQ-01 — Each part kind:** The eval documents shall hold a planted failure in each part kind: heading, list item, table row, fenced block and paragraph.
- **E04-REQ-02 — Each failure of the judges:** The eval documents shall hold a planted failure for each check of the first release, PF1, UP1, IM1 and IM2, and its expected line shall name the check id (D492, D503).
- **E04-REQ-03 — Table name:** The eval documents shall hold 1 planted table-name failure with its expected line.
- **E04-REQ-04 — Simple forms:** The eval documents shall hold forms that the book calls simple, such as 2 parents that name their children on different dimensions, each with a forbidden line.
- **E04-REQ-05 — Place:** Each expected and each forbidden line shall name its section and lines.
- **E04-REQ-06 — Held-out part:** Each case file shall name the held-out part of its document, which no tuning reads.
- **E04-REQ-07 — Fictional:** The eval documents shall name no project, client or real product.
- **E04-REQ-08 — Plan outside software:** The eval set shall hold 1 plan outside software, such as the floor plan of a house, as a markdown document.
- **E04-REQ-09 — Plan lines:** The plan shall hold planted failures with expected lines and forms the book calls simple with forbidden lines, in the case form of the grader.
- **E04-REQ-10 — No rule for the plan:** The plan shall stay an eval document, and no rule, check or judge shall stand for it.
- **E04-REQ-11 — Line form:** Each expected and forbidden line shall name the check id, the type, the abstraction name, the section and the lines, and no item kind; once the abstractions file of its document is frozen, it shall name the abstraction id of that file (AD-24).
- **E04-REQ-12 — No dropped check in the cases:** The case folders, their `README.md`, `expected.md` and `held-out.md` shall hold no line, check or stage of WM1, CF1, the refuter or the verifier.
- **E04-REQ-13 — Expected abstractions:** Each case folder shall hold `expected-abstractions.md` with 1 line for each abstraction that a reader of the document would name, with its name, its lines, its parent and each stated rule and relation (OKR-13).
- **E04-REQ-14 — Extraction measure:** The skill `run-eval` shall hold a script that gives, per document, the share of expected abstractions found by name and lines, the count of extracted abstractions with no expected match, and the stability of the ids and spans over 3 extractions, at no model cost for the script part (OKR-13).
- **E04-REQ-15 — Flip measure:** The skill `run-eval` shall hold the script `flip-measure.mjs` that reads the 3 `results.json` files of 1 document and writes, per judge, the pairs of abstraction id and check id whose result is not the same in all 3 runs, a `dropped` against a `fail` counting as a flip, and the pairs whose evidence differs as a warning (OKR-8, D501). *Replaced on 2026-12-24 by story 13.10 (D519).*
- **E04-REQ-16 — Frozen abstractions file:** The eval README shall rule that each case folder holds 1 reviewed `abstractions.json`, written after the extraction measure, that every judge run of the case reads with `abstractions --abstractions`, and a script at no model cost shall fail a judge run of a case that has none (D508, AD-24).

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **5.1** | Fictional architecture documents with planted failures | E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07 | INV-1, INV-2, INV-7 | none |
| **5.2** | 1 plan outside software | E04-REQ-08, E04-REQ-09, E04-REQ-10 | INV-1, INV-5, INV-7 | none |
| **5.3** | The expected and forbidden lines of every case in the form of the smaller engine | E04-REQ-02, E04-REQ-11, E04-REQ-12 | INV-1, INV-2, INV-5, INV-7 | none |
| **5.4** | The expected abstractions of each eval document | E04-REQ-13 | INV-1, INV-2, INV-5, INV-7 | none |
| **5.5** | The extraction measure in the skill run-eval | E04-REQ-14 | INV-1, INV-2, INV-5, INV-7 | none |
| **5.6** | The flip measure in the skill run-eval | E04-REQ-15 | INV-1, INV-2, INV-5, INV-7 | none |
| **5.7** | The rule and the guard of the frozen abstractions file | E04-REQ-16 | INV-1, INV-2, INV-5, INV-7 | none |

## Done when

- Each planted failure and each simple form has its expected or forbidden line, each document lists its expected abstractions, and the extraction and flip measures stand written with their tests on hand-made files (D495).
- No line names WM1, CF1 or an item kind, and the case files describe no verify stage.
- The frozen abstractions files are written in epic E09 after the extraction measure, not here (D495).

## Boundaries

- Non-goal: the eval cases of the code review under `plugins/laminar/evals/review/`, and the code-style eval cases.
- Non-goal: a rule or a judge for the plan outside software; the plan tests the reach of D426 and stays an eval document.
- Touch point: the 3 eval documents of the thin slice and the case form of the grader; owner: epic-thin-slice.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E04
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-18
- source — docs/records/decisions.md, D426, D467, D495

## Notes

- Decision: 2026-12-17 — the epic is written in phase 1; the graded runs of the full set and of the plan are story 10.5, so this epic lists no OKR (D495).
- Decision: 2026-12-17 — the epic waits for epic E03, because each expected line names the id of a check that E03 writes.
- Decided by D493 (AD-3, OQ-16): a table gets the kinds table and column, and whether table items pay is read on the planted table-name failure in phase 2 (story 10.5).
- Decided by D510: the plan outside software has the bands at least half kept, all kept, and all kept in 3 of 3 runs, each with 0 findings on its simple forms and no release gate; where it misses the passable band, the release claims no reach beyond software and a backlog ticket records the result.
- Decision: 2026-12-17 — no unit test, integrity pass or run stands in this epic in phase 1 (D495).
- Risk: the illustrations of the book stop at rooms, menus, kitchens and cars, and the plan tests the reach of D426 beyond software.
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511): the eval documents of stories 5.1 and 5.2 stay as written, and their lines are rewritten by story 5.3; the stories 5.4 to 5.7 add the expected abstractions, the extraction measure, the flip measure and the frozen-file rule.
- Decision: 2026-12-18 — the judge eval reads a frozen abstractions file, so a change of extraction never moves an id under a judge, and the extractor is measured apart from the judges (D508).
- Assumption: the frozen file of each case is written in epic E09 (story 10.16), because it needs the paid extraction; this epic writes only the rule, the guard and the form of the lines.
- Decision: 2026-12-24 — D519 and D520: the lines and the measures follow the step engine; new UP1 documents are story 13.13. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The reads that are still wanted stand in the stories 7.8, 7.9 and 7.13 of epic-most-findings-of-a-document-are-right.
