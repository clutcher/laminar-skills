---
id: 13
type: story
title: "The merge and the refute and verify files"
parent: epic-thin-slice
covers: [E01-REQ-11]
okrs: []
invariants: [INV-4, INV-5]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The merge and the refute and verify files

## Description

A merge script decides only what a script can check, folds repeats, numbers the rest and writes the refute and verify files that the generic refuter and verifier read.

## Requirements

- **E01-REQ-11 — Stale plan:** IF the returns belong to another plan by the plan fingerprint, THEN the merge shall stop.
- **E01-REQ-11 — Schema:** IF a return fails its schema, THEN the merge shall drop it with its reason and count it.
- **E01-REQ-11 — Item of the call:** IF the `itemId` of a possible finding is no item of its call, THEN the merge shall drop it with its reason.
- **E01-REQ-11 — Place outside:** IF the quoted place of a possible finding lies outside the line ranges that the judge file of its call printed (`shownPlaces`), THEN the merge shall drop it with its reason.
- **E01-REQ-11 — Quote not in source:** IF the quoted text of a possible finding does not stand in the source at its place, compared by the same normalizer as the quoted-name check, THEN the merge shall drop it with its reason.
- **E01-REQ-11 — Fold:** WHEN 2 possible findings of 1 item and 1 check id share a quoted line, the merge shall fold them into 1, join their places and keep the claim of the higher confidence, the earlier one on a tie; 2 findings with no shared line shall stay 2.
- **E01-REQ-11 — Decided findings:** WHERE the caller passes a file of decided findings, the merge shall match each entry by check id and item id, send a matched finding past the refuter and the verifier, and never drop or lower it (D465, AD-11).
- **E01-REQ-11 — Files:** The merge shall number the rest by the order of the items in the source and then by check id, write 1 refute file for each possible finding and 1 verify file for each item, and pass the `Refutation:` lines to the verify workflow, which starts a verifier call only for an item with a refuted possible finding.
- **E01-REQ-11 — No specific rule:** The merge shall not clear a generic finding by a specific rule.

## Invariants & Boundaries

- Binding invariants: `INV-4` (no invented names), `INV-5` (failure only)
- Must not change: `MergeStep` and the other files of the code review.
- Fixed by a ruling: the 8 steps of the merge, the `shownPlaces` check, the fold only on a shared quoted line and the decided-findings step (D465, D493, AD-11). The builder builds on the architecture and decides none of them; the narrowing acts in the plan, not here (AD-13).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-11 | Returns of another plan | The merge stops | Unit test on fixture returns |
| E01-REQ-11 | A return that fails its schema, and a finding with an unknown item id | Each dropped with its reason | Unit test |
| E01-REQ-11 | A place outside the shown places | Dropped with its reason | Unit test |
| E01-REQ-11 | A quote not in the source | Dropped with its reason | Unit test |
| E01-REQ-11 | 2 findings of 1 item and 1 check that share a quoted line, and 2 that share none | 1 finding, and 2 findings | Unit test |
| E01-REQ-11 | A decided-findings file with 1 matching entry | The finding skips the refute and verify files and stays in its own list | Unit test |

Verify: Read the unit tests of the merge against AD-11 and read that each row of the table has a written test on fixture returns. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR17, FR18
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, section The possible finding, the merge and the verdicts
- source — docs/records/decisions.md, D292, D501

## Notes

- Paid runs: none; no test runs in this phase (D495).
- Decided by D493 (AD-11, OQ-8): the meeting of a specific rule and a generic finding stays with the refuter and the verifier; the first release ships no specific judge, and it reopens when a judge bound to a kind of code ships.
- Decided by D465 (AD-11): a writer keeps an optional file of decided findings, with the check id, the item id, a scope of `item`, `name` or `section`, the reason, who decided and a reason class; a rename gives a new item id, so the finding returns, and a project narrowing stays apart.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — void: the merge with its refute and verify files has no place in an engine with no verify stage; story 7.25 removes the files and story 7.26 writes the results step (D501).
