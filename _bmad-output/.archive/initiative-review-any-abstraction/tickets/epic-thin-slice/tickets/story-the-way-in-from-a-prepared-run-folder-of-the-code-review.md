---
id: 10
type: story
title: "The way in from a prepared run folder of the code review"
parent: epic-thin-slice
covers: [E01-REQ-19]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The way in from a prepared run folder of the code review

## Description

The code review's own extract and prepare run unchanged on the eval cases whose expected lines name Prediction Failure, and the way in turns each prepared method abstraction into an item of kind operation. The paid half, which grades the generic judge on the laminar-layer lines, is story 10.7 of epic E09.

## Requirements

- **E01-REQ-19 — Case list:** The way in shall list the eval cases whose `judges.txt` names the method judge and whose `expected.md` names Prediction Failure.
- **E01-REQ-19 — Items from the run:** WHEN a prepared run folder of the code review is given, the way in shall convert each prepared method abstraction into an item of kind operation, with its signature as boundary, its body as contents, its class as parent and its other methods as siblings.
- **E01-REQ-19 — Reach at no cost:** The way in shall run the judge match at no model cost and list the items that check PF1 reaches.
- **E01-REQ-19 — Read only:** The way in shall read the prepared run folder and change no file of the code review.

## Invariants & Boundaries

- Binding invariants: `INV-10` (code review unchanged)
- Must not change: the code review, its extract, prepare and eval cases; the way in serves the migration test only (AD-2).
- Fixed by a ruling: no call-site judge, only laminar-layer lines (D465, D432), and the eval cases of today's method judge are never used for tuning (D335).
- Fixed by a ruling: the way in is `items --from-code-run`, for the migration test only, and it reads the prepared run folder of the code review and changes none of its files (D493, AD-2, AD-14); the converted items carry `sourceRoot` and places relative to it (AD-2). The builder builds on the architecture and decides none of it.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-19 | The case list command of the architecture | The list of cases | Read of the command; story 10.1 runs it |
| E01-REQ-19 | The converted items of 1 case | Items of kind operation with parent and siblings | Unit test |
| E01-REQ-19 | The match on the converted items | The items that PF1 reaches | Test at no model cost |

Verify: Read the unit tests and the match test of the way in, and read the converted items that its fixture expects against the source of 1 prepared run folder. The builder runs no test (D495); story 10.1 runs the tests and the case list command.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, OKR-12
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, The migration test; AD-2, AD-19
- source — docs/records/decisions.md, D335, D432, D465, D467, D474, D495

## Notes

- Paid runs: none; the paid half, the share of OKR-12, the miss classes and the spend go are story 10.7 (D495).
- The eval cases of today's method judge, which the command of the architecture lists, are never used to tune the generic judge body; they stay held out for the judge split (D335).
- Decision: 2026-12-17 — the title and scope change from "The migration test on the eval cases of today's method judge" to the way in, because the graded half is a run (D495).
- Decided by D493 (AD-2): the way in from a prepared run folder of the code review is read only and serves this test only.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.29, which writes the code-run way in in the new form (D503).
