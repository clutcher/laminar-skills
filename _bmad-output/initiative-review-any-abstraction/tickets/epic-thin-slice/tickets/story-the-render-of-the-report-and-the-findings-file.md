---
id: 14
type: story
title: "The render of the report and the findings file"
parent: epic-thin-slice
covers: [E01-REQ-13]
okrs: []
invariants: [INV-5, INV-6]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [9]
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

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-6` (no fix in a finding)
- Must not change: `RenderStep` and the other files of the code review.
- Fixed by a ruling: no field for a fix (D471, AD-12).
- Left to the builder (PROPOSED): the layout of the report and the key names of the findings file inside AD-12 and the contract of the architecture; the builder writes the chosen forms into this story, never into the decisions record (D476).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-13 | Hand-made returns of 2 findings | The report prints failure, item path, place, check id, claim | Unit test |
| E01-REQ-13 | The findings file | No key for a fix | Unit test |
| E01-REQ-13 | A narrowed item | Listed under its narrowing line | Unit test |

Verify: Run the unit tests of the render on hand-made returns and read that all pass.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR21
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, section The result a caller reads
- source — docs/records/decisions.md, D273, D427, D431, D471

## Notes

- Paid runs: none.
