---
id: 2
type: story
title: "The full coverage report"
parent: epic-extraction-and-coverage
covers: [E02-REQ-10, E02-REQ-11, E02-REQ-12]
okrs: []
invariants: [INV-4, INV-5]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: medium
---

# The full coverage report

## Description

The coverage report of the thin slice grows to the full form: every stated part of every part form, each lookup that found nothing, such as a parent or a user with no item, and the count by status. An absence is no defect.

## Requirements

- **E02-REQ-10 — Full coverage:** The coverage report shall list each stated part of each part form with its status, and the count of parts by status.
- **E02-REQ-11 — Empty lookups:** IF a lookup finds nothing, such as a parent or a relation end, THEN the coverage report shall list it.
- **E02-REQ-12 — Absence is no finding:** The coverage report shall report no absence as a finding.

## Invariants & Boundaries

- Binding invariants: `INV-4` (no invented names), `INV-5` (failure only)
- Must not change: the status names of the thin report of story 7.7: entered, left out with a reason, left out with no reason, dropped by the quoted-name check.
- Fixed by a ruling: the coverage by script (D501).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-10 | Hand-made returns for each eval document | Each stated part with its status and the count by status | Unit test |
| E02-REQ-10 | A part that no kept item cites | Not entered | Negative unit test |
| E02-REQ-11 | A user name with no item | The lookup is listed | Unit test |
| E02-REQ-12 | A document with an absence | No finding in the report | Unit test |

Verify: Read the unit tests of the coverage script on hand-made returns and read that each row of the table has a written test, then read the report that each eval document is expected to give from its hand-made returns against its stated parts. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR8, NFR7
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5
- source — docs/records/decisions.md, D426, D501

## Notes

- Paid runs: none; the 100% share of OKR-4 is read on the graded runs of story 10.5 (D495).
- Settled by D501: the thin form of the report stands in E01; this story keeps the full part forms, the empty lookups and the counts.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the full coverage report stays as written; its read of items becomes a read of abstractions and relations in story 3.5 (AD-5).
- 2026-12-30 — stays open: the read of the coverage report that each eval document is expected to give has no record. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the coverage report that each eval document is expected to give.
