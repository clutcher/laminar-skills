---
id: 10
type: story
title: "The migration test on the eval cases of today's method judge"
parent: epic-thin-slice
after: [3, 9]
okrs: ["OKR-12"]
refined: false
hitl: false
---

# The migration test on the eval cases of today's method judge

## Description

The code review's own extract and prepare run unchanged on the eval cases whose expected lines name Prediction Failure, the method abstractions become items of kind operation, and the generic judge with the generic refuter and verifier is graded on those lines. Each miss is classed by the input the generic judge lacked.

## Requirements

Verify: Done when the share of the expected Prediction Failure findings that the generic judge finds is recorded as OKR-12, with each miss and the input it lacked.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, OKR-12
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01, The migration test
- source — docs/records/decisions.md, D429, D335

## Notes

- Open for the party review: disagreement 1 of the architecture with the PRD: OKR-12 and E01 say the generic judge runs with a call-site judge, a judge bound to a kind of code that D432 puts after the first release; the architecture runs the generic judge alone and classes each miss by the input it lacked.
- Open for the party review: AD-2 is PROPOSED: the way in from a prepared run folder of the code review is read only and serves the migration test only.
- The paid run, about $5 by the architecture, needs the go of the person who runs the session (INV-12).
