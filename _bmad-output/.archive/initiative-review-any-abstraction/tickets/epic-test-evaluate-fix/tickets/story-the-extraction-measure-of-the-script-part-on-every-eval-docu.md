---
id: 14
type: story
title: "The extraction measure of the script part on every eval document"
parent: epic-test-evaluate-fix
covers: [E09-REQ-40]
okrs: [OKR-13]
invariants: [INV-3, INV-4, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["5.5", "5.4"]
refined: true
hitl: true
risk: medium
---

# The extraction measure of the script part on every eval document

## Description

The first step of phase 2 after the free checks: the extraction measure runs the script part of the extraction on every eval document and gives the recall, the unmatched count and the stability, at no model cost, so a reviewer reads them before the first paid extraction. It reads abstractions files of version 3 and the `expected-abstractions.md` tables with the column `Enclosing abstraction`.

## Requirements

- **E09-REQ-40 — Extraction measure at no model cost:** WHEN the extraction measure of the script part runs on every eval document, it shall give the recall by name and lines, the unmatched count and the stability, at no model cost, and a reviewer shall read them before any paid run (OKR-13).

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-12`
- Fixed by a ruling: the script part is measured at no model cost, and the Haiku extractor over 3 paid extractions (AD-24, D508).
- A miss is fixed in the script part in epic E02 at its source (E09-REQ-07).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-40 | Every eval document | The recall, the unmatched count and the stability are written | Extraction measure script, output read |

Verify: Done when the extraction measure of the script part is run on every eval document, its figures are read and each miss is fixed or recorded with its reason.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5, AD-24
- source — docs/records/decisions.md, D501, D511, D508

## Notes

- Paid runs: none; the measure costs $0.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-23 — the script part it measures holds the tree of the section and the decision of a `Rule:` line (D516 a and b, stories 12.1, 12.2 and 12.6).
- Decision: 2026-12-24 — D523: the script part is now the readers and the join, run with no text answer on abstractions files of version 4, so its recall is read on the abstractions of fixed forms only; story 10.15 measures the whole extraction.
- 2026-12-26, at $0 on 4a3a0191 with 3 reader repairs not yet committed: the script part finds 895 of 1190 expected abstractions, 33 have no expected match and 25 of 25 documents are stable over 3 runs; with no text answer, table rows and prose are not read. Repaired: a sequence message that names an endpoint calls it, and a GraphQL field of a type of its schema makes a depends (relations 17 to 21 of 145). Left out: a message that says it reads stays a call, because only a list of words can tell (toy shop returns, line 92). Expected-file fault, left as it is, because an eval case changes only by the book or a person: api-design-of-a-bicycle-workshop has no row for the 200 of GET /v1/receipts/{number} and puts its fields directly under the endpoint. A reviewer reads the figures before any paid run. No command of run-eval builds the script-part file; the driver stands in .workspace/release-1/extraction-script-part/.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.8, by D526 (a).
