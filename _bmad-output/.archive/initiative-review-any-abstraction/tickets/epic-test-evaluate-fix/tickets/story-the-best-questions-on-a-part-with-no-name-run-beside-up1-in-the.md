---
id: 30
type: story
title: "The best questions on a part with no name run beside UP1 in the present engine"
parent: epic-test-evaluate-fix
covers: [E09-REQ-62, E09-REQ-63, E09-REQ-71]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: false
hitl: false
risk: high
---

# The best questions on a part with no name run beside UP1 in the present engine

## Description

The best questions of the tests on a part with no name can be run in the present engine beside UP1, on Haiku and on Sonnet, and a class gives them its public methods and its public fields as 2 lists.

The tests ran outside the engine, so nothing shows yet that the engine asks the same. This story brings the questions in as setups, which are checks folders with their own agents, and changes the engine only where the setups need it. Nothing is paid.

## Requirements

- **E09-REQ-62 — Best questions beside UP1:** WHEN `plan` gets the checks folder of a setup of the best questions on a part with no name, the present engine shall ask these questions with the texts that the tests measured, beside UP1 and with no change of its questions (D524 f).
- **E09-REQ-63 — 2 lists of a class:** The present engine shall give the questions the public methods and the public fields of a class as 2 lists: a public method that only returns a field stands in the list of the methods, a private member stands in neither, and no question sees a method and a field in 1 list (D521 z).
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`
- Must not change: the questions of UP1, the ids, the folders and the 5 check files, which story 15.2 changes later (D524 f).
- Must not change: any file of the code review (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-62 | `plan --checks-folder` on each setup folder, on a stored abstractions file | Each question text equals the text that was measured, or each difference is listed with its reason; UP1 gives the same calls as before | Tests, at no model cost |
| E09-REQ-63 | A class with methods, fields, a getter and private members, a record, and a class with 1 method and 1 field | 2 lists with only public members, the getter among the methods, and no list with a method and a field | Tests of the way in from code |
| E09-REQ-71 | The setups | The text of each question stands in its agent file in the tree | Read |

Verify: Done when the tests of the abstraction-review pass, `plan` on each setup prints the calls of its questions, and a comparison at no model cost shows that the message and the question of a known list equal those of the test that measured them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2, 3 and 6: the exact texts, the joined forms, and the plugin against the lab with the open place for the 3 full runs
- source — docs/records/decisions.md, D521, D524

## Notes

- State: a builder works on this story since 2026-12-25; its files stand uncommitted in the tree.
- The setups stand as fixtures of the rules-check tests: the form on Haiku, the form on Sonnet, and the form on Sonnet without the instruction to answer short.
- Decision: 2026-12-25 — D524 (n) settles the flow of UP. The setups of this story stay as evidence, and story 15.4 ships the flow. The question whether each entry belongs at all leaves.
- 2026-12-26: closed. The setups stand as evidence, and story 15.4 ships the flow that D524 (n) settles.
