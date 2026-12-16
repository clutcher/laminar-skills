---
id: 2
type: story
title: "The judge match, the project narrowings and the cost plan"
parent: epic-thin-slice
covers: [E01-REQ-07, E01-REQ-08, E01-REQ-09]
okrs: []
invariants: [INV-9, INV-10]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1, 5]
refined: true
hitl: false
risk: high
---

# The judge match, the project narrowings and the cost plan

## Description

Each check declares the inputs it needs, and the plan sends it every item that gives them, many to many, with no map of kinds to judges and no mode filter. The plan also reads the project narrowings and prices every stage from copied token prices.

## Requirements

- **E01-REQ-07 — Reach by inputs:** WHEN the plan runs, it shall send each check every item that gives the inputs of the check, whose kind the check allows.
- **E01-REQ-07 — Kind other:** The plan shall send an item of kind other to each check whose inputs the item gives.
- **E01-REQ-07 — No kind map:** The plan shall hold no map of kinds to judges and no filter by mode.
- **E01-REQ-07 — Judge file:** The plan shall write the judge file of 1 call with the item, its parent, its siblings and only the inputs that the record needs.
- **E01-REQ-08 — Absence:** IF an item lacks a declared input, THEN the plan shall send it to no call of that check.
- **E01-REQ-08 — Bare name:** IF an item has a name and no statement of what it holds or does, THEN the plan shall send it to no call of check P1.
- **E01-REQ-07 — Narrowing:** WHEN a project narrowing leaves out an item for a check, the plan shall send that item to no call of the check and list it as left out.
- **E01-REQ-07 — Narrowing refused:** IF a narrowing line names neither item names nor a prefix below the root of a tree, THEN the reader shall refuse it.
- **E01-REQ-09 — Stages:** The cost plan shall count the extract, judge, refute and verify stages.
- **E01-REQ-09 — Prices:** IF a copied price row differs from the table of the code review, THEN a test shall fail.
- **E01-REQ-09 — Filtered:** The cost plan shall say filtered only where a filter was passed.

## Invariants & Boundaries

- Binding invariants: `INV-9` (absence is no defect), `INV-10` (code review unchanged)
- Must not change: `CostPlan.mjs` and every file of the code review; the engine copies the 3 price rows and imports neither.
- Fixed by a ruling: the needs of P1 (D463), no screen in E01 (D471, AD-9), the price rows and the model set by the plan (D470), narrowing only (D465).
- Left to the builder (PROPOSED): the closed list of input names and the rule that gives each, the exact form of the narrowing line (AD-13), and the starting constants of the averages of a generic judge, each with its source named in a comment (AD-17); the builder records the forms.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-07 | Each eval document and items file | The list of items each check reaches, read by a reviewer | Test at no model cost |
| E01-REQ-08 | An item with a bare name | No P1 call | Negative test |
| E01-REQ-07 | A narrowing for a heading name | The item is left out and listed | Unit test |
| E01-REQ-07 | A narrowing that covers every item | The reader refuses it | Negative unit test |
| E01-REQ-09 | A copied price row changed | The test fails | Equality test |

Verify: Run the tests of the match and the cost plan at no model cost, and read the list of items that each check reaches on each eval document.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR11, FR20, INV-9, NFR1, NFR2
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-8, AD-9, AD-13, AD-17, section The match, the narrowings, the judge plan and the cost plan
- source — docs/records/decisions.md, D437, D463, D465, D470, D471

## Notes

- Paid runs: none.
- Open question: whether `.claude/rules/authority.md`, section 9, names the narrowing of D465 is a change of a rules file outside this story (AD-13).
