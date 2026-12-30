---
id: 2
type: story
title: "The judge match, the project narrowings and the cost plan"
parent: epic-thin-slice
covers: [E01-REQ-07, E01-REQ-08, E01-REQ-09]
okrs: []
invariants: [INV-9, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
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
- **E01-REQ-07 — Input names:** The plan shall give each input by 1 fixed rule from the closed list of AD-8: `name`, `boundary`, `contents`, `partialContents`, `parent`, `siblings`, `users`, `uses`, `writers`, `limits`, `decisionIndex` and `callSites`, where `uses`, `writers` and the siblings are derived and never stored, and `callSites` is reserved (D493).
- **E01-REQ-07 — Selection:** The plan shall read `Needs all`, `Needs any` and `Minimum parts` from each record and send each check every item that gives its needs, shows its minimum parts, whose kind its `Kinds` allows and that its `Partial contents` line allows (D492, D493, AD-8).
- **E01-REQ-07 — Calls:** The plan shall write 1 judge call per item and check where `Unit` is `item`, and 1 call per parent where `Unit` is `children`; leaf items that give neither `contents` nor `partialContents` and reach 1 check of unit `item` under 1 parent shall share 1 call of at most 20 items in the order of the source (AD-8).
- **E01-REQ-07 — Judge file:** The plan shall write the judge file of 1 call with the item, its parent, its siblings and only the inputs that the record needs, and shall write the line ranges that the file prints as `shownPlaces` of the call (AD-11).
- **E01-REQ-07 — Records no item gives:** The plan shall print each record whose needs no item can give.
- **E01-REQ-08 — Absence:** IF an item lacks a declared input, THEN the plan shall send it to no call of that check.
- **E01-REQ-08 — Bare name:** IF an item has a name and no statement of what it holds or does, THEN the plan shall send it to no call of check PF1.
- **E01-REQ-07 — Narrowing:** WHEN a project narrowing leaves out an item for a check, the plan shall send that item to no call of the check and list it as left out.
- **E01-REQ-07 — Narrowing line:** The reader shall take the form `- Narrows: <check id> leaves out <kind>[, <kind>] named "<name>"[, "<name>"]` or `` - Narrows: <check id> leaves out <kind>[, <kind>] under `<item id prefix>` ``, with 1 check id per line, at least 1 kind and never `any`, in the conventions files whose `paths:` name the document, and a file with no `paths:` covers every source (D493, AD-13).
- **E01-REQ-07 — Narrowing refused:** IF a narrowing line names a check id that no record holds, or names neither item names nor a prefix below the root of a tree, THEN the reader shall refuse it and name the file and the line (D493, AD-13).
- **E01-REQ-09 — Stages:** The cost plan shall count the extract, judge, refute and verify stages.
- **E01-REQ-09 — Prices:** IF a copied price row differs from the table of the code review, THEN a test shall fail.
- **E01-REQ-09 — Filtered:** The cost plan shall say filtered only where a filter was passed, `--checks` or `--items-under`.
- **E01-REQ-09 — Starting averages:** The averages of a generic judge shall start as constants copied from the measured averages of the method judge, each with its source named in a comment, until a graded run measures its own (AD-17).
- **E01-REQ-09 — Per stage:** The cost plan shall hold a line for each stage, so a graded run can compare its measured cost with it stage by stage and show the verifier on its own line (D510, AD-17).

## Invariants & Boundaries

- Binding invariants: `INV-9` (absence is no defect), `INV-10` (code review unchanged)
- Must not change: `CostPlan.mjs` and every file of the code review; the engine copies the 3 price rows and imports neither.
- Fixed by a ruling: the needs of PF1 (D511), no screen in E01 (D501, AD-9), the price rows and the model set by the plan (D474, D498), narrowing only (D465), and the input names, the selection, the narrowing line and the cost plan (D492, D493, D510; AD-8, AD-13, AD-17). The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-07 | Each eval document and items file | The list of items each check reaches, read by a reviewer | Test at no model cost |
| E01-REQ-08 | An item with a bare name | No PF1 call | Negative test |
| E01-REQ-07 | A narrowing line with an unknown check id | The reader refuses it with file and line | Negative unit test |
| E01-REQ-09 | The cost plan of 1 run | A line for each stage, the verify stage included | Unit test |
| E01-REQ-07 | A narrowing for a heading name | The item is left out and listed | Unit test |
| E01-REQ-07 | A narrowing that covers every item | The reader refuses it | Negative unit test |
| E01-REQ-09 | A copied price row changed | The test fails | Equality test |

Verify: Read the tests of the match and the cost plan against AD-8, AD-13 and AD-17, and read that the test of the reach lists the items that each check reaches on each eval document. The builder runs no test (D495); story 10.1 runs them, and a reviewer reads the reach lists before any paid run.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR11, FR20, INV-9, NFR1, NFR2
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-8, AD-9, AD-13, AD-17, section The match, the narrowings, the judge plan and the cost plan
- source — docs/records/decisions.md, D465, D501, D511

## Notes

- Paid runs: none; no test runs in this phase (D495).
- Decided by D465 (AD-13): section 9 of `.claude/rules/authority.md` names the narrowing of D465 in 1 sentence; that is a change of a rules file outside this story, and the story never edits it.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 7.21 and 7.22 and by story 3.7 of epic E02: the match by types and `requires`, the message, the plan of 1 call per pair, the cost plan of 2 stages and the narrowing line without a kind (D498, D511).
