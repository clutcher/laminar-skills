---
id: 1
type: story
title: "The data structures of the new engine are designed and checked"
parent: epic-engine-is-ready
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-10, E01-REQ-14]
invariants: [INV-5]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: []
refined: false
hitl: true
risk: high
---

# The data structures of the new engine are designed and checked

## Description

The new engine of the skill `abstraction-review` must take everything that the 20 judges of the code review need. This story gives the design of the data structures that do this, before the engine is extended. The skill `design` of the plugin checks them.

## Requirements

- **REQ-01 — Abilities covered:** WHEN the design is done, the design shall say for each of E01-REQ-01 to E01-REQ-14 how the new engine meets it, or why it needs no data structure.
- **REQ-02 — Read today:** The design shall name a reader for each field that it adds.
- **REQ-03 — Both kinds of decision:** The design shall keep a business rule and a design decision as records of their own, also where no abstraction holds the decision (E01-REQ-03).
- **REQ-04 — Checked design:** The skill `design` shall check the design in 1 or 2 passes (D524 (yy)), and the architect shall take each finding or reject it with a reason.
- **REQ-05 — Cost of the check:** IF the check is a paid run, THEN the session shall state its estimate, get the go and record the measured cost (INV-3).

## Invariants & Boundaries

- Binding invariants: `INV-5` (No client words)
- Must not change: the code review and its judges, and no code of the engine in this story.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The list of the epic | Each item has its place in the design or its reason | Read |
| REQ-02 | Each new field | A named reader | Read |
| REQ-03 | A shop rule told by no class | A record of the decision with its place | Read of the design |
| REQ-04, REQ-05 | The check of the skill `design` | Each finding taken or rejected with a reason, with estimate and cost | Report of the check |

Verify: Done when the design covers each of E01-REQ-01 to E01-REQ-14, the skill `design` ran 1 or 2 passes on it, and each finding is taken or rejected with a reason.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, sections 1 to 8
- source — docs/records/decisions.md, D524 (yy)

## Notes

- Assumption: risk is high, because each later story builds on these structures.
- REQ-01: section 8 of the architecture gives 1 row for each of E01-REQ-01 to E01-REQ-14.
- REQ-02: the tables of the architecture have a column for the reader of each field.
- REQ-03: section 2 of the architecture holds the record of a decision, also where no abstraction holds it.
- REQ-04: the skill `design` ran 1 pass on 2026-12-27, and each of its findings is taken or rejected with a reason. A fresh critic then checked the result against the code, and its 19 points are answered. The pass did not finish its last step, which is the migration plan and the answer check, and no second paid pass ran.
- REQ-05: the measured cost of the pass is $11.48. The estimate was $9 with a stop at $12, and the user gave the go on 2026-12-27 before the pass started.
- Decision: 2026-12-27 — the decider closes this story and changes REQ-04 to the words of D524 (yy), because 1 pass ran and each of its findings is answered. The migration plan is not needed, because the stories hold the steps.
- Decision: 2026-12-27 — the name is `CheckTarget`. The 3 classes of the code graph keep their names, and story 2.1 decides on them.
