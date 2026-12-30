---
id: 11
type: story
title: "Under follows the tree"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-09]
okrs: []
invariants: [INV-3, INV-4]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1, 7]
refined: true
hitl: false
risk: medium
---

# Under follows the tree

## Description

A section holds what it states, and an abstraction keeps an id of its own under a heading. A filter by the id alone therefore reviews a section without most of its abstractions and says nothing. Kind of work: script code, tests and shipped prose.

## Requirements

- **E12-REQ-09 — Plan:** WHEN `--under` names an id, the plan shall reach each abstraction where it, or an abstraction on its chain of enclosing abstractions, has that id or an id below it by whole segments.
- **E12-REQ-09 — Narrowing:** WHEN a narrowing line `leaves out under` names an id, the script shall leave out each abstraction that the same match reaches.
- **E12-REQ-09 — Owner:** WHERE the stated owner of a rule or a part stands in another section, both filters shall follow the owner.
- **E12-REQ-09 — Scope:** The scope of a decided finding for 1 abstraction shall be named `abstraction`.
- **E12-REQ-09 — Old scope:** IF a decided finding has the scope `item`, THEN the script shall refuse it.
- **E12-REQ-09 — Texts:** `reference.md` and `SKILL.md` shall state the match of `under` and the scope `abstraction`.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Not covered: the id of an abstraction, the tree that the extraction builds and every agent body.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Section | Given `--under` with the id of a section that holds an abstraction with an id of its own | Then the plan reaches that abstraction | Test |
| Narrowing | Given a line `leaves out under` with the same id | Then the report lists that abstraction as left out | Test |
| Whole segments | Given an id that starts with the same letters and is no whole segment | Then nothing under it is reached | Test |
| Scope | Given a decided finding with the scope `item` | Then the script refuses it | Test |

Verify: Read the scripts, the tests, `reference.md` and `SKILL.md` against each row; the tests run in story 10.1.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D517, D495
- 2026-12-24 — built for D517 (a) and (b) (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the tests and the checklist). The acceptance of this story is not met until that run is clean.

## Notes

- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces the code of `--under` and of a narrowing under an id; the rule of D517 (a) stays. The text above stays as the record of what was written.
- 2026-12-30 — stays open: the read of the scripts, tests and skill texts against each row has no record. The refusal of the scope `item` has its test.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the scripts, tests and skill texts against each row.
