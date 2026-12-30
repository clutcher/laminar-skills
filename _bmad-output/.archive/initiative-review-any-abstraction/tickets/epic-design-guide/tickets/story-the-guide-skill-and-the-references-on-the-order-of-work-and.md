---
id: 4
type: story
title: "The guide skill and the references on the order of work and on parts and names"
parent: epic-design-guide
covers: [E07-REQ-03, E07-REQ-09, E07-REQ-11, E07-REQ-12, E07-REQ-13]
okrs: []
invariants: [INV-1, INV-2, INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["6.5"]
refined: true
hitl: false
risk: medium
---

# The guide skill and the references on the order of work and on parts and names

## Description

The skill `abstraction-guide` is `SKILL.md` and 5 references (D509); this story writes the skill file, the reference on the order of work and the reference on parts and names, which hold the failure questions of PF1 and UP1.

## Requirements

- **E07-REQ-03 — Principles:** The guide shall hold the 2 principles with their procedures in the words of the book, as the way to fix what a self-check finds.
- **E07-REQ-09 — Core only:** The guide shall hold no topic slice in phase 1.
- **E07-REQ-11 — 6 files:** The guide shall be 6 files in the skill folder: `SKILL.md` and the 5 references order of work, parts and names, decisions and data, types and boundaries, and the checks of the review, so the architect loads only the file of the step at hand (D509).
- **E07-REQ-12 — Order of work:** The reference on the order of work shall give the order in which the writer meets the failure questions of the checks, and cover simplicity and flexibility only, with correctness and performance marked later (D509).
- **E07-REQ-13 — Parts and names:** The reference on parts and names shall hold the failure questions of PF1 and UP1 with their book sentences, and give no naming rule for API or schema types beyond the book's sentences (D509).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-7`, `INV-8`
- Must not change: the book and every rule narrower than the book, which stay in the skill code-style (D509).
- Fixed by a ruling: the guide ships in the first release (D501); it covers simplicity and flexibility now and correctness and performance later; the guide sentence of UP1 is a book sentence (D509).
- Fixed by the architecture, AD-16 as changed by D509: 1 heading per failure in the order of the book, a self-check per named part, the 2 principles as the way to fix; the file layout of AD-16 as 1 file is void.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-11 | The skill folder | `SKILL.md` and the 2 references stand and each loads alone | Read |
| E07-REQ-13 | The reference on parts and names | PF1 and UP1 questions with book sentences and no naming rule for API or schema types | Read |

Verify: Read the files against D509, AD-16 and the book sentences they quote; the builder runs no checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-design-guide/epic-design-guide.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-16
- source — docs/records/decisions.md, D501, D509

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e44d7caf.
- Run owed in phase 2: story 10.1 (rules checks) and story 10.19 (the 1-round goal), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - vocabulary rows failure question, child (abstraction sense), named part
  - guideFile setting still names SKILL.md; 2.7 uses only its folder, which is fine
  - advisory glossary-word-outside-the-slice 'driving principle' belongs to the book author's glossary
  - the UP1 failure question wording drifted from checks-of-the-review.md and was sent back
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.6 of epic step-engine replaces the guide references on the order of work and on parts and names. The text above stays as the record of what was written.
- 2026-12-30 — Dropped: D525 (e) replaces the layout of the guide, so the references that this story read are gone.
