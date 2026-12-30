---
id: 14
type: story
title: "The render of the report and the findings file"
parent: epic-thin-slice
covers: [E01-REQ-13]
okrs: []
invariants: [INV-5, INV-6]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The render of the report and the findings file

## Description

The render writes a report for a reader and a findings file for a process, and each finding names its failure, item path, place, check id and claim with no field for a fix.

## Requirements

- **E01-REQ-13 — Report order:** The report shall print for each finding the failure first, then the item path, the place, the check id and the claim.
- **E01-REQ-13 — Findings file:** The findings file shall key each finding by check id and item id, with a version field.
- **E01-REQ-13 — No fix field:** The findings file shall hold no key for a direction, a fix or a proposal.
- **E01-REQ-13 — Left out:** The report shall list each item that a project narrowing left out, under the line that left it out.
- **E01-REQ-13 — Claim:** The claim of a finding shall be 1 sentence of what the reader meets.
- **E01-REQ-13 — Decided findings:** The report shall print each matched decided finding in its own section with its decision, and the findings file shall hold it in `decidedFindings`, never dropped and never lowered (D465, AD-11).
- **E01-REQ-13 — Stage costs and coverage:** The findings file shall hold the counts of the coverage report and the cost of each stage, as `ReviewResult` of the architecture gives them (D493).

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-6` (no fix in a finding)
- Must not change: `RenderStep` and the other files of the code review.
- Fixed by a ruling: no field for a fix (D427, AD-12).
- Fixed by a ruling: the keys of the findings file are the `Finding` and `ReviewResult` types of the section The result a caller reads, with the version field 1 (D493, AD-12, AD-14); the report prints the failure first. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-13 | Hand-made returns of 2 findings | The report prints failure, item path, place, check id, claim | Unit test |
| E01-REQ-13 | The findings file | No key for a fix | Unit test |
| E01-REQ-13 | A narrowed item | Listed under its narrowing line | Unit test |
| E01-REQ-13 | A matched decided finding | Printed in its own section with its decision, and held in `decidedFindings` | Unit test |

Verify: Read the unit tests of the render on hand-made returns against `ReviewResult` and read that each row of the table has a written test. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR21
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, section The result a caller reads
- source — docs/records/decisions.md, D273, D427, D431, D501

## Notes

- Paid runs: none.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.27, which renders the findings file and the report from the fail results (D501).
