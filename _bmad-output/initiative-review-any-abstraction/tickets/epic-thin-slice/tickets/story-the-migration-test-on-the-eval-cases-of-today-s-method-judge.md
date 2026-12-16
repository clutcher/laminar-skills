---
id: 10
type: story
title: "The migration test on the eval cases of today's method judge"
parent: epic-thin-slice
covers: [E01-REQ-19, E01-REQ-21]
okrs: [OKR-12]
invariants: [INV-10, INV-12]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1, 2, 5, 9, 12, 14, 16]
refined: true
hitl: false
risk: high
---

# The migration test on the eval cases of today's method judge

## Description

The code review's own extract and prepare run unchanged on the eval cases whose expected lines name Prediction Failure, the method abstractions become items of kind operation, and the generic judge with the generic refuter and verifier is graded on the laminar-layer lines. Each miss is classed by the input the generic judge lacked.

## Requirements

- **E01-REQ-19 — Case list:** The test shall list the eval cases whose `judges.txt` names the method judge and whose `expected.md` names Prediction Failure.
- **E01-REQ-19 — Items from the run:** WHEN the code review's own extract and prepare have run unchanged, the test shall convert each prepared method abstraction into an item of kind operation, with its signature as boundary, its body as contents, its class as parent and its other methods as siblings.
- **E01-REQ-19 — Reach at no cost:** The test shall run the judge match at no model cost and list the items that check P1 reaches.
- **E01-REQ-19 — Laminar lines only:** The paid half shall grade only the Prediction Failure lines of laminar-layer rules, expected and forbidden, by the sort of story 7.16.
- **E01-REQ-19 (OKR-12) — Share recorded:** WHEN the paid half finishes, the share of the expected lines that the generic judge finds shall be recorded.
- **E01-REQ-19 — Miss classed:** Each miss shall be listed with the input the generic judge lacked.
- **E01-REQ-19 — No tuning:** IF a body of the generic review is changed after a read of these cases, THEN the test shall be reported as tuned and its share shall not count.
- **E01-REQ-21 (INV-12) — Go first:** IF the paid half has no go of the person who runs the session, THEN it shall not start.

## Invariants & Boundaries

- Binding invariants: `INV-10` (code review unchanged), `INV-12` (paid runs within limits)
- Must not change: the code review, its extract, prepare and eval cases; the way in from a prepared run folder is read only and serves this test only (AD-2).
- Fixed by a ruling: no call-site judge, only laminar-layer lines (D464, D432), the eval cases of today's method judge never used for tuning (D335).
- Left to the builder (PROPOSED): the form of the way in from a prepared run folder and of the miss classes, inside AD-2.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-19 | The case list command of the architecture | The list of cases | Command and count |
| E01-REQ-19 | The converted items of 1 case | Items of kind operation with parent and siblings | Unit test |
| E01-REQ-19 | The match on the cases | The items that P1 reaches | Test at no model cost |
| E01-REQ-19 | The paid half | The share and the misses with their lacking input | Graded run, after the go |

Verify: Read the recorded share of OKR-12, the list of misses with their lacking input, and the statement that no body was tuned on these cases.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, OKR-12
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, The migration test; AD-2, AD-19
- source — docs/records/decisions.md, D335, D429, D432, D464

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): the paid half of the migration test, about $5 by the architecture.
- The eval cases of today's method judge, which the command of the architecture lists, are never used to tune the generic judge body; they stay held out for the judge split (D335).
- Settled by D464 and D432: OKR-12 and E01 drop the call-site judge; each miss is classed by the input it lacked, such as the call sites, which is the evidence for the judges bound to a kind of code after the first release.
