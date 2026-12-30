---
id: 1
type: story
title: "Fictional architecture documents with planted failures"
parent: epic-eval-documents
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07]
okrs: []
invariants: [INV-1, INV-2, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.6"]
refined: true
hitl: false
risk: high
---

# Fictional architecture documents with planted failures

## Description

The fictional documents of the thin slice grow to a planted failure in each part kind, 1 planted table-name failure, and the forms the book calls simple that must pass, such as 2 parents that name their children on different dimensions.

## Requirements

- **E04-REQ-01 — Each part kind:** The eval documents shall hold a planted failure in each part kind: heading, list item, table row, fenced block and paragraph.
- **E04-REQ-02 — Each failure of the judges:** The eval documents shall hold a planted failure for each check of the first release, PF1, UP1, IM1 and IM2, and its expected line shall name the check id (D492, D503).
- **E04-REQ-03 — Table name:** The eval documents shall hold 1 planted table-name failure with its expected line.
- **E04-REQ-04 — Simple forms:** The eval documents shall hold forms that the book calls simple, such as 2 parents that name their children on different dimensions, each with a forbidden line.
- **E04-REQ-05 — Place:** Each expected and each forbidden line shall name its section and lines.
- **E04-REQ-06 — Held-out part:** Each case file shall name the held-out part of its document, which no tuning reads.
- **E04-REQ-07 — Fictional:** The eval documents shall name no project, client or real product.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-2` (no project code), `INV-7` (book only)
- Must not change: the 3 documents that story 7.6 wrote, except to add the planted failures and the case lines named here; the eval cases of the code review.
- Fixed by a ruling: the documents stand in the templates of the architect, and the held-out part is read by the graded runs and by no tuning (D467).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | The case files | A planted failure in each part kind, with section and lines | Read against the book |
| E04-REQ-02 | The expected lines | Each names the id of a check that a judge body holds | Read against the judge bodies |
| E04-REQ-03 | The case files | 1 table-name failure with its expected line | Read |
| E04-REQ-04 | The case files | Each simple form with a forbidden line | Read against the book |
| E04-REQ-06 | The case files | The held-out part named | Read |

Verify: Read each planted failure and each simple form against the book sentence it rests on and the check id that can raise it, and read that each case file names its held-out part.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR25, FR26
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, section The thin slice E01
- related — _bmad-output/backlog/story-table-and-column-names-judged-as-names.md
- source — docs/records/decisions.md, D426, D467

## Notes

- Paid runs: none; the integrity pass and the graded runs are stories 10.1 and 10.5 (D495).
- Decided by D493 (AD-3, OQ-16): a table gets the kinds table and column, and whether table items pay is read on the planted table-name failure in phase 2 (story 10.5).
- Decided by D492: each expected line names 1 of the check ids PF1, IM1, IM2, WM1, CF1 and UP1; the story needs the judge bodies of epic E03 read, and runs nothing (D495).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the fictional documents stay as written; their expected and forbidden lines are rewritten by story 5.3 (D503, AD-24).
- 2026-12-30 — stays open: the read of each planted failure and simple form against the book has no record.
- 2026-12-30 — `after` no longer names story 4.12 of epic generic-judges, which is dropped.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-most-findings-of-a-document-are-right/story 7.9.
