---
id: 2
type: story
title: "1 plan outside software"
parent: epic-eval-documents
covers: [E04-REQ-08, E04-REQ-09, E04-REQ-10]
okrs: []
invariants: [INV-1, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# 1 plan outside software

## Description

1 plan outside software, such as the floor plan of a house, is written as an eval document with planted failures and forms the book calls simple, so that phase 2 can grade it by the same rules and show that the rules are generic.

## Requirements

- **E04-REQ-08 — Plan outside software:** The eval set shall hold 1 plan outside software, such as the floor plan of a house, as a markdown document.
- **E04-REQ-09 — Plan lines:** The plan shall hold planted failures with expected lines and forms the book calls simple with forbidden lines, in the case form of the grader.
- **E04-REQ-10 — No rule for the plan:** The plan shall stay an eval document, and no rule, check or judge shall stand for it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-5` (failure only), `INV-7` (book only)
- Must not change: the checks and the judge bodies; the plan adds no rule.
- Fixed by a ruling: the simplicity rules hold for any abstraction (D426); the correctness and performance checks stay with software (D426, AD-20), so the plan plants no such failure.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-08 | The plan | A markdown document of a plan outside software | Read |
| E04-REQ-09 | The case file of the plan | Each planted failure with section, lines and expected line; each simple form with forbidden line | Read against the book |
| E04-REQ-10 | The files of the plugin | No rule, check or judge for the plan | Read |

Verify: Read each planted failure and each simple form of the plan against the book sentence it rests on, and read that no rule file names the plan.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR25, FR26
- source — docs/records/decisions.md, D426

## Notes

- Paid runs: none; the graded run of the plan is story 10.5, read against the bands of D510: at least half kept, all kept, all kept in 3 of 3 runs, each with 0 on its simple forms, and no release gate (D495).
- Risk: the illustrations of the book stop at rooms, menus, kitchens and cars, and this plan tests the reach of D426 beyond software; the plan stays an eval document, not a rule.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Kept: 2026-12-18 — the plan outside software stays as written; its lines are rewritten by story 5.3.
- 2026-12-30 — stays open: the read of the planted failures and simple forms of the plan against the book has no record.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-most-findings-of-a-document-are-right/story 7.9.
