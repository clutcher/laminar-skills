---
id: 2
type: story
title: "The Incomplete Mental Model judge"
parent: epic-generic-judges
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-15, E03-REQ-16]
okrs: []
invariants: [INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The Incomplete Mental Model judge

## Description

2 checks of 1 failure, Incomplete Mental Model, each with its own judge file (D492): IM1 asks whether the reader needs a part that stands outside the named whole because 1 decision is stated in several places, and a rule item gives the decision index as an input; IM2 asks whether 1 part is written by 2 or more named parts, so a reader of 1 writer cannot see the other (D493). The procedures stand in the section The checks of the first release of the architecture (D493). These are the first judges after PF1, and they follow the form that story 7.5 builds.

## Requirements

- **E03-REQ-01 — One question:** Each judge body shall hold the record of 1 check whose question is the question of the book for Incomplete Mental Model.
- **E03-REQ-02 — Own judge files:** The check IM1 shall stand in `judge-incomplete-mental-model-im1.md` and the check IM2 in `judge-incomplete-mental-model-im2.md`, each with its own record (D492).
- **E03-REQ-02 — Record fields:** Each record shall hold the 11 data lines of AD-7: check id, failure, tier, needs all, needs any, minimum parts, partial contents rule, unit, kinds, question and guide sentence.
- **E03-REQ-02 — Needs of IM1:** The record of IM1 shall declare `Needs all: name, decisionIndex`, `Minimum parts: none`, `Partial contents: skip` and `Unit: item`; the record of IM2 shall declare `Needs all: name, writers`, `Partial contents: judge` and `Unit: item` (D493, AD-8).
- **E03-REQ-03 — Absence is no defect:** IF an item lacks an input that the record declares, THEN the plan shall send that item to no call of this check.
- **E03-REQ-04 — Whole only:** IF the check needs the whole, THEN its record shall skip partial contents; this holds for IM1.
- **E03-REQ-05 — Failure only:** The judge body shall name no direction and no fix.
- **E03-REQ-06 — Model:** The judge file shall set the model Sonnet and a fixed effort.
- **E03-REQ-07 — Decision index:** The check IM1 shall read the rule items of the document tree and the design tree as the decision index of a rule item, read every entry of the index in order, set aside an entry on another subject, and report every place that holds the same decision, 1 call and 1 finding for each rule item (D493).
- **E03-REQ-07 — Rules entries of IM1:** The body of IM1 shall state that a reference to the rule by its name is a use and no second place, that a different decision that looks the same is no finding, and that the claim names the parts that hold the decision only where 2 or more of the places stand under named parts of the design tree (D427, D493).
- **E03-REQ-16 — Several writers:** The check IM2 shall name the data the item holds, read each writer and the lines that state what it writes, and report where 2 or more named parts write the same data, with the claim of what a reader of 1 writer cannot see of the other (D493).
- **E03-REQ-16 — No single owner:** The claim of IM2 shall never name a single owner as missing, and a part that the document declares a shared contract shall be no finding (D493, D23).
- **E03-REQ-15 — Rules of form:** The judge body shall follow the rules of form for the folder of the generic judges.

## Invariants & Boundaries

- Binding invariants: `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review; the body of check PF1.
- Fixed by a ruling: a rule stated in several sections is a finding on the document tree, and on the design only where the document names 2 owners (D427, AD-21); a table written by 2 writers is judged as Incomplete Mental Model (D493); check ids (D492); the data lines in the body (D511).
- Fixed by a ruling (D493, D492): the needs, the unit and the procedure of IM1 and IM2, the 1 call for each rule item with the decision index, and 1 judge file for each check, so no 2 checks share a body. Rejected by the architecture: 1 call over the whole index, whose unit is no abstraction. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01 | The judge body | 1 record whose question is a sentence of the book | Read against the book |
| E03-REQ-02 | The judge body | The reader of story 7.5 lists all fields | Unit test |
| E03-REQ-03 | An item with no decision index | No call of this check | Test at no model cost |
| E03-REQ-04 | A partial item | No call of this check | Test at no model cost |
| E03-REQ-05, E03-REQ-06 | The judge file | No direction or fix, model Sonnet | Read |
| E03-REQ-07 | A fixture with 1 rule in 3 sections | 1 call for each rule item, and each call holds the rule items of both trees | Test at no model cost |
| E03-REQ-16 | A fixture item with 2 named writers of 1 part | A call of IM2 with both writers | Test at no model cost |
| E03-REQ-16 | An item with 1 writer | No call of IM2 | Test at no model cost |
| E03-REQ-16 | The body of IM2 | No claim of a missing single owner, and the shared-contract entry | Read |

Verify: Read the 2 judge bodies against the book sentence of each question and the procedures of the architecture, and read the unit test of the reader and the tests of the match, which are written to give the stated calls on the fixture cases. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR10, FR12, FR13
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-8, AD-21, section Explicitly deferred decisions
- source — docs/records/decisions.md, D335, D427, D467, D474, D492, D493, D511

## Notes

- Paid runs: none; the wording-test record of this body is story 10.3 and the run of the judge is story 10.4 (D495).
- Decided by D492 and D493: the ids are IM1 and IM2 (a 2-letter failure marker and a number), and each check has its own judge file.
- Decided by D493: IM2 carries the 2 writers of 1 table, judged as an Incomplete Mental Model and never as a check of a single owner.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 4.10 (IM1) and 4.11 (IM2), which rewrite the judge on Haiku with a declaration in its frontmatter (D498, D501, D511).
