---
id: 13
type: story
title: "The merge and the refute and verify files"
parent: epic-thin-slice
covers: [E01-REQ-11]
okrs: []
invariants: [INV-4, INV-5]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [12]
refined: true
hitl: false
risk: medium
---

# The merge and the refute and verify files

## Description

A merge script decides only what a script can check, folds repeats, numbers the rest and writes the refute and verify files that the generic refuter and verifier read.

## Requirements

- **E01-REQ-11 — Stale plan:** IF the returns belong to another plan by the plan fingerprint, THEN the merge shall stop.
- **E01-REQ-11 — Place outside:** IF the quoted place of a possible finding lies outside the item and the inputs of the call, THEN the merge shall drop it with its reason.
- **E01-REQ-11 — Quote not in source:** IF the quoted text of a possible finding does not stand in the source at its place, THEN the merge shall drop it with its reason.
- **E01-REQ-11 — Fold:** WHEN 2 possible findings share 1 item and 1 check id, the merge shall fold them into 1.
- **E01-REQ-11 — Files:** The merge shall number the rest and write 1 refute file and 1 verify file for each.
- **E01-REQ-11 — No specific rule:** The merge shall not clear a generic finding by a specific rule.

## Invariants & Boundaries

- Binding invariants: `INV-4` (no invented names), `INV-5` (failure only)
- Must not change: `MergeStep` and the other files of the code review.
- Left to the builder (PROPOSED): AD-11 as a whole, which the architecture marks PROPOSED, inside its 5 steps; the narrowing acts in the plan, not here.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-11 | Returns of another plan | The merge stops | Unit test on fixture returns |
| E01-REQ-11 | A place outside the item | Dropped with its reason | Unit test |
| E01-REQ-11 | A quote not in the source | Dropped with its reason | Unit test |
| E01-REQ-11 | 2 findings of 1 item and 1 check | 1 finding | Unit test |

Verify: Run the unit tests of the merge on fixture returns and read that all pass.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR18
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, section The possible finding, the merge and the verdicts
- source — docs/records/decisions.md, D292, D436

## Notes

- Paid runs: none.
- Open question: OQ-8 of the PRD, the meeting of a specific rule and a generic finding, stays with the refuter and the verifier; it reopens when a judge bound to a kind of code ships.
