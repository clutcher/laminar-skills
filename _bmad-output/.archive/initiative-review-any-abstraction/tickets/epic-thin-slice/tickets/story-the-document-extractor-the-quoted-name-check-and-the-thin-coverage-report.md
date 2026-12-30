---
id: 7
type: story
title: "The document extractor, the quoted-name check and the thin coverage report"
parent: epic-thin-slice
covers: [E01-REQ-15, E01-REQ-16]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The document extractor, the quoted-name check and the thin coverage report

## Description

A script outlines the markdown document, 1 extractor agent reads each batch of sections, and a script drops every name, boundary, limit or user that does not stand word for word in its cited lines. A coverage report derived by script lists every stated part before any judge runs.

## Requirements

- **E01-REQ-15 — Outline:** The outline script shall write the document tree and the list of stated parts with their lines, and cut the sections into batches.
- **E01-REQ-15 — Batch:** The extract workflow shall start 1 extractor agent for each batch, and a batch shall hold whole sections in the order of the document, up to `MAXIMUM_BATCH_LINES = 200` source lines, with a longer section cut at its subheadings (D493, AD-5).
- **E01-REQ-15 — Batch file:** The batch file shall hold, under their labels, `Document:`, `Outline:`, `Stated parts:` and `Lines:`, and the message of the extractor shall be the path of that file (D493, AD-5).
- **E01-REQ-15 — Stated parts:** The outline shall count as a stated part a heading, each list item at any depth, each table row with the header row, a whole fenced block and a paragraph, and shall list front matter, HTML comments and the table separator row as left out by the script with the reason (D493, AD-5).
- **E01-REQ-15 — Return:** The extractor shall return items with batch-local refs and write no id and no `childIds`; the items script shall build the ids, the children and the `itemId` of each user, join 1 design item stated in 2 batches into 1, and list a parent it does not find as an empty lookup (D493, AD-4, AD-5).
- **E01-REQ-15 — Quoted names:** IF a name, boundary, limit or user does not stand word for word in its cited lines, THEN the items script shall drop it with its reason.
- **E01-REQ-15 — No owner:** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own item under each section that states it.
- **E01-REQ-16 — Entered by script:** The coverage script shall mark a stated part as entered only where a kept item cites its lines.
- **E01-REQ-16 — Statuses:** The coverage report shall list each stated part as entered, left out with a reason, left out with no reason, or dropped by the quoted-name check.
- **E01-REQ-16 — Silent lookup:** IF a lookup finds nothing, THEN the coverage report shall list it.
- **E01-REQ-16 — Before judges:** The plan shall refuse to run before the coverage report exists.
- **E01-REQ-16 — No finding:** The coverage report shall report no absence as a finding.

## Invariants & Boundaries

- Binding invariants: `INV-3` (no invented owner), `INV-4` (no invented names)
- Must not change: the extractors of the code review.
- Fixed by a ruling: the coverage by script (D501) and the rule with no owner (D427).
- Fixed by a ruling: the outline, the stated parts, the batches, the batch file and the return of the extractor (D493, AD-5); the batch limit is a constant that story 10.4 measures. The builder builds on the architecture and decides none of them.
- Out of scope: the full part forms, the change marks and the conventions of E02.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-15 | A markdown document | An outline with stated parts and batches | Unit test |
| E01-REQ-15 | A returned name not in its lines | Dropped with its reason | Negative unit test |
| E01-REQ-15 | A rule with no owner | Its own item under each section that states it | Unit test |
| E01-REQ-16 | A returned list of items | Each stated part with its status | Unit test |
| E01-REQ-15 | The extract workflow file | 1 extractor call for each batch, with the batch file path as its message | Read |
| E01-REQ-15 | A document with front matter and a table | The front matter and the separator row listed as left out by the script, the header row a stated part | Unit test |

Verify: Read the unit tests of the outline, the check and the coverage against AD-5, and read the coverage report that each eval document gives from hand-made returns, by its expected form. The builder runs no test and no fake run (D495); story 10.1 runs the tests and the fake run of the extract workflow.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR5, FR6, FR8, INV-3, INV-4, NFR7
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-4, AD-5, AD-21, section The document extractor and the coverage report
- source — docs/records/decisions.md, D292, D426, D427, D501

## Notes

- Paid runs: none; the wording-test record of the extractor body by `.claude/rules/agent-bodies.md`, section 14, is story 10.3, and the paid extraction of the eval documents is story 10.4 (D495).
- Settled by D501: the thin coverage report stands in E01; E02 keeps the change marks, the conventions and the full part forms.
- This story absorbs the earlier story of the thin coverage report, which is dropped.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 3.5 and 3.6 of epic E02, which split the extraction into a script part and a checked Haiku extractor, and by story 3.2 for the coverage report (D498, AD-5).
