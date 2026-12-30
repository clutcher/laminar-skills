---
id: 3
type: story
title: "The Working Memory Overload judge"
parent: epic-generic-judges
covers: [E03-REQ-08]
okrs: []
invariants: [INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The Working Memory Overload judge

## Description

1 call asks 1 natural question: does the reader hold more parts at once than the named whole lets them keep in mind, read from the parts visible in the item. The check is WM1, with its own judge file (D492), and its procedure stands in the section The checks of the first release of the architecture (D493).

## Requirements

- **E03-REQ-08 — Visible parts:** The Working Memory Overload check shall judge the parts visible in the item against the named whole.
- **E03-REQ-08 — One question:** The judge body shall hold the record of 1 check whose question is the question of the book for Working Memory Overload.
- **E03-REQ-08 — Whole only:** The record shall skip partial contents, so a partial item reaches no call of this check.
- **E03-REQ-08 — Failure only:** The judge body shall name no direction and no fix.
- **E03-REQ-08 — Needs and gate:** The record of WM1 shall declare `Needs all: name`, `Needs any: contents, uses`, `Minimum parts: 5`, `Partial contents: skip` and `Unit: item`, so the plan sends an item only where 5 or more parts are visible (D492, D493, AD-8, AD-9).
- **E03-REQ-08 — Procedure:** The body shall write the procedure of WM1: name what the item is for, name 1 task that a reader does by that name, list each thing that the text makes the reader hold at once for that task, and report only where more than about 4 stand side by side with no stated name that groups them (D493).
- **E03-REQ-08 — Rules entries:** The body shall quote "what counts as a single item determines how much complexity you can handle" and the entry that a used item read through 1 stated contract counts as 1, and shall state that a count is never a finding on its own (D493).

## Invariants & Boundaries

- Binding invariants: `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review, and the form of the records that story 7.5 builds.
- Fixed by a ruling (D493): the needs, the unit, the gate and the procedure of WM1, and the visible parts as the children, used items, conditions and states that the text of the item makes the reader hold, each listed with its line. The builder builds on the architecture and decides none of them. The quotes of the rules entries are checked by the quote check against the manuscript in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-08 | The judge body | 1 record whose question is a sentence of the book | Read against the book |
| E03-REQ-08 | A partial item | No call of this check | Test at no model cost |
| E03-REQ-08 | An item with no visible parts | No call of this check | Test at no model cost |
| E03-REQ-08 | An item with 4 visible parts, and an item with 5 | No call, and a call | Test at no model cost |

Verify: Read the judge body against the book sentence of its question and the procedure of the architecture, and read the reader test and the match tests, which are written to give the stated calls. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR10, FR12
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-8, section Explicitly deferred decisions
- source — docs/records/decisions.md, D335, D427, D467, D474, D492, D511

## Notes

- Paid runs: none; the wording-test record is story 10.3 and the run is story 10.4 (D495).
- Decided by D510: the judge is written in phase 1 and stays in the first release only where it passes its own gate in phase 2 (story 10.6); a failure moves it to a backlog ticket with its measured result.
- Decided by D493 (AD-8): the dependencies a section lists enter as `uses`, derived from the `users` of other items, and never stored.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — void: the check WM1 leaves the review of any abstraction (D503); story 4.12 removes its files.
