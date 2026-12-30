---
id: 12
type: story
title: "The judge workflow, a thin layer over the calls"
parent: epic-thin-slice
covers: [E01-REQ-10]
okrs: []
invariants: [INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The judge workflow, a thin layer over the calls

## Description

The judge workflow starts the calls of a judge plan in parallel, checks each return against a schema and resumes a stopped run, and it does nothing else; scripts do the plan, the merge, the render and the cost (D474).

## Requirements

- **E01-REQ-10 — Start calls:** WHEN a judge plan is given, the workflow shall start each call of the plan with the model that the plan writes for it.
- **E01-REQ-10 — No defaults map:** The workflow shall keep no map of default models.
- **E01-REQ-10 — Unknown key:** IF a return holds a key outside its schema, THEN the workflow shall refuse the return.
- **E01-REQ-10 — Resume:** WHEN a run stops, the workflow shall resume with the calls that have no return.
- **E01-REQ-10 — Thin:** The workflow shall decide no plan, merge, render or cost.

## Invariants & Boundaries

- Binding invariants: `INV-6` (no fix in a finding), `INV-10` (code review unchanged)
- Must not change: the workflows of the code review.
- Fixed by a ruling: the Workflow tool as a thin layer (D474), the model set by the plan alone (D498), no field for a fix (D427).
- Fixed by a ruling: the schema of the judge return sets `additionalProperties: false` and holds no key for a fix (D427, AD-12); the code workflows set no such limit today, so the fake run of story 10.1 tries that the Workflow tool refuses an unknown key. The judge workflow takes the plan of AD-8 and its `shownPlaces`, and the merge drops a return that fails the schema (D493, AD-11).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-10 | The workflow file | The call starts with the model of the plan and no defaults map | Read |
| E01-REQ-10 | The schema of the judge return | `additionalProperties: false` and no key for a direction or a fix | Read |
| E01-REQ-10 | The resume step | Only the calls with no return start again | Read |

Verify: Read the workflow file against AD-12 and AD-14, and read that it holds no plan, merge, render or cost logic. The builder runs no fake run (D495); the fake run that shows the refusal of an unknown key is story 10.1.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR5
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, AD-14, AD-18
- source — docs/records/decisions.md, D474, D501, D511

## Notes

- Paid runs: none; the fake run of the workflow, which tries that the Workflow tool refuses an unknown key (AD-12 PROPOSED), is story 10.1 (D495).
- Open question: whether to drop the Workflow tool for another runner is a backlog question (D474, PRD OQ-19).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.24, which slims the judge workflow to 1 call per pair on Haiku (D498).
