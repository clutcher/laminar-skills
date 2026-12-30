---
id: 1
type: story
title: "Every part form of a markdown document enters both trees"
parent: epic-extraction-and-coverage
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# Every part form of a markdown document enters both trees

## Description

The extractor of the thin slice widens to every part form: headings, list items, table rows, fenced blocks and paragraphs, each into the design tree or the document tree with the limits its source states. A schema written in a document enters as table items and column items.

## Requirements

- **E02-REQ-01 — Part forms:** The outline script shall list each heading, list item, table row, fenced block and paragraph as a stated part with its lines.
- **E02-REQ-02 — Where a part enters:** Each stated part shall enter the design tree as an item of its kind, or the document tree as a section or rule item, or stand in the coverage report as left out with a reason.
- **E02-REQ-03 — Schema in a document:** WHEN a document writes a schema in a table or a fenced block, the extractor shall enter table items and column items.
- **E02-REQ-04 — Limits:** The items file shall keep each limit that the source states for an item, standing word for word in its cited lines.
- **E02-REQ-05 — Quoted names for every form:** IF a name, boundary, limit or user of any part form does not stand word for word in its cited lines, THEN the items script shall drop it with its reason.

## Invariants & Boundaries

- Binding invariants: `INV-3` (no invented owner), `INV-4` (no invented names)
- Must not change: the extractors of the code review; the form of the item that story 7.1 writes, except for the kinds table and column.
- Fixed by a ruling: the rule with no owner (D427), the coverage by script (D501), the quoted-name check (D427).
- Fixed by a ruling (D493): the closed list of 15 kinds, with `table` and `column` for a schema written in a document (AD-3), and the outline, the stated parts, the batches of at most `MAXIMUM_BATCH_LINES = 200` source lines and the return of the extractor (AD-5). The builder builds on the architecture and decides none of them; whether table items pay is read in phase 2.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | A fixture document with each part form | Each part listed with its lines | Unit test of the outline |
| E02-REQ-02 | Hand-made returns for each part form | Each part enters a tree or stands as left out with a reason | Unit test |
| E02-REQ-03 | A fixture table that writes a schema | Table items and column items | Unit test |
| E02-REQ-04 | A limit that does not stand in its lines | The limit is dropped with its reason | Negative unit test |
| E02-REQ-05 | A name of a list item that does not stand in its lines | The item is dropped with its reason | Negative unit test |

Verify: Read the unit tests of the outline and the items check, and read that each row of the table has a written test; read the outline that each eval document is expected to give against its source lines. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR3, FR5, FR6
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-5
- related — _bmad-output/backlog/story-forms-the-design-model-does-not-hold.md
- source — docs/records/decisions.md, D426, D427, D467, D501

## Notes

- Paid runs: none; no test runs in this phase. The run of the unit tests and the checklist, and the paid extraction of the eval documents, stand in epic E09 (D495).
- The part of backlog 66 about a schema written in a document is folded in here; the rest of backlog 66 stays in the backlog (analysis section 3).
- Decided by D493 (AD-3, OQ-16): a table gets the kinds table and column, and whether table items pay is read in phase 2 on the planted table-name failure of the eval documents (story 10.5).
- Decided by D498 (AD-18): the Haiku extractor is a later A/B, after the drop rate of the quoted-name check is known; this story builds the Sonnet extractor only.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 3.5 and 3.6, which split the extraction into a script part and a checked Haiku extractor with the abstraction form (D498, D503, AD-5).
