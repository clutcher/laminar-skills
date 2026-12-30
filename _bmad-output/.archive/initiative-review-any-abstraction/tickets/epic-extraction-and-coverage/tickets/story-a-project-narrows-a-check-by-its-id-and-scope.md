---
id: 3
type: story
title: "A project narrows a check by its id and scope"
parent: epic-extraction-and-coverage
covers: [E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# A project narrows a check by its id and scope

## Description

A project leaves the headings of a fixed template out of 1 check by the id of the check and a scope, through a narrowing line in its conventions folder. The review lists each left-out item apart, and the skill holds no rule for the template.

## Requirements

- **E02-REQ-13 — Narrowing read:** WHEN the paths of a project conventions file name the reviewed document, the reader shall read each narrowing line of that file.
- **E02-REQ-14 — Headings of a fixed template:** WHEN a narrowing line leaves out the headings of a fixed template for 1 check, the plan shall send those items to no call of that check and list them as left out.
- **E02-REQ-14 — Listed apart:** The render shall list each left-out item under the narrowing line that left it out.
- **E02-REQ-15 — No rule in the skill:** The skill shall hold no rule for the headings of any template.
- **E02-REQ-16 — Never off:** IF a narrowing line would leave out every item of a check, THEN the reader shall refuse it.

## Invariants & Boundaries

- Binding invariants: `INV-7` (book only), `INV-10` (code review unchanged)
- Must not change: `ProjectConventions.mjs` and the conventions of the code review; the engine reads the file with a reader of its own.
- Fixed by a ruling: a project narrows the scope of a laminar check and never turns one off or adds to one (D465, AD-13); the report lists the left-out items and drops no finding (D273).
- Fixed by a ruling: the form of the narrowing line, `- Narrows: <check id> leaves out <kind>[, <kind>] named "<name>"[, "<name>"]` or `` - Narrows: <check id> leaves out <kind>[, <kind>] under `<item id prefix>` ``, with 1 check id per line and a name matched after the id normalization (D493, AD-13); story 7.2 builds the reader and this story reuses it and writes no second form.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-13 | A fixture conventions file whose paths name a fixture document | The line is read | Unit test |
| E02-REQ-14 | A line that narrows PF1 for 3 heading names of a decision template | Those items reach no PF1 call and are listed as left out | Test at no model cost |
| E02-REQ-15 | The files of the skill | No heading name of a template in a rule | Read |
| E02-REQ-16 | A line with no names and no prefix | The reader refuses it | Negative unit test |

Verify: Read the unit tests of the reader and the plan on the fixture conventions file, and read the left-out list that the render is written to produce for it. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR9, FR20
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-13
- source — docs/records/decisions.md, D273, D430, D465, D467

## Notes

- Paid runs: none.
- Decision: 2026-12-17 — this story follows D465 and AD-13 (RULED): a narrowing leaves items out of the calls of 1 check, and the earlier text, an Overrides line that removes findings, is retired.
- Decided by D465 (AD-13): section 9 of `.claude/rules/authority.md` names the narrowing of D465 in 1 sentence; the story never edits that file.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 3.7, which writes the narrowing line without a kind (D503, AD-13).
