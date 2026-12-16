---
id: 12
type: story
title: "The judge workflow, a thin layer over the calls"
parent: epic-thin-slice
covers: [E01-REQ-10]
okrs: []
invariants: [INV-6, INV-10]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# The judge workflow, a thin layer over the calls

## Description

The judge workflow starts the calls of a judge plan in parallel, checks each return against a schema and resumes a stopped run, and it does nothing else; scripts do the plan, the merge, the render and the cost (D472).

## Requirements

- **E01-REQ-10 — Start calls:** WHEN a judge plan is given, the workflow shall start each call of the plan with the model that the plan writes for it.
- **E01-REQ-10 — No defaults map:** The workflow shall keep no map of default models.
- **E01-REQ-10 — Unknown key:** IF a return holds a key outside its schema, THEN the workflow shall refuse the return.
- **E01-REQ-10 — Resume:** WHEN a run stops, the workflow shall resume with the calls that have no return.
- **E01-REQ-10 — Thin:** The workflow shall decide no plan, merge, render or cost.

## Invariants & Boundaries

- Binding invariants: `INV-6` (no fix in a finding), `INV-10` (code review unchanged)
- Must not change: the workflows of the code review.
- Fixed by a ruling: the Workflow tool as a thin layer (D472), the model set by the plan alone (D470), no field for a fix (D471).
- Left to the builder (PROPOSED): the schema form that sets `additionalProperties: false`; the fake run tries that the Workflow tool refuses an unknown key, because the code workflows set no such limit today.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-10 | A fake plan of 3 calls | 3 starts, each with its model | Fake run |
| E01-REQ-10 | A return with a direction key | The return is refused | Fake run |
| E01-REQ-10 | A stopped run | Only the calls with no return start again | Fake run |

Verify: Run the fake run of the workflows and read that the unknown key is refused.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR5
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, AD-14, AD-18
- source — docs/records/decisions.md, D470, D471, D472

## Notes

- Paid runs: none; the fake run costs $0.
- Open question: whether to drop the Workflow tool for another runner is a backlog question (D472, PRD OQ-19).
