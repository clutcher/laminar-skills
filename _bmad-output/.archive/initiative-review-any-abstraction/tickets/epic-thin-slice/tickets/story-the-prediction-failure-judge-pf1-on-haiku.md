---
id: 23
type: story
title: "The Prediction Failure judge PF1 on Haiku"
parent: epic-thin-slice
covers: [E01-REQ-33, E01-REQ-34]
okrs: []
invariants: [INV-5, INV-6, INV-7, INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [20, 21]
refined: true
hitl: false
risk: high
---

# The Prediction Failure judge PF1 on Haiku

## Description

Step 6 of the order of work, first judge: the body and the declaration of PF1, which asks 1 fast question of recognition on 1 abstraction, whether the prediction from the name matches what the abstraction states, and answers pass or fail.

## Requirements

- **E01-REQ-33 — PF1 body:** The body of the PF1 judge shall follow the form of AD-22 in 4 sections, ask the book's question of the name against what the abstraction states with the prediction slot before the found slot, judge a partial abstraction only on whether a stated added part fits the name, and name no direction and no fix.
- **E01-REQ-34 — PF1 declaration:** The PF1 judge file shall declare `laminarCheck` with the id PF1, the type `generic-abstraction`, `sends` of the abstraction, its parent and its children, and the `requires` expression of AD-7, shall set Haiku at low effort and no tools, and no larger model unless its own measure fails (D498, D503).

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-7`, `INV-8`, `INV-9`
- Must not change: the judge files of the code review.
- Fixed by a ruling: Haiku at low effort from the first version, a short body, no numbered procedure (D498); pass or fail only (D511); the check id PF1 (D492); the abstraction is of the type `generic-abstraction` (D503).
- Fixed by the architecture: the body of the 4 sections and 300 to 500 words as a target, the slots `prediction` then `found`, a fail needs both slots with text and different after normalization, `tools: []`; the file `judge-prediction-failure-pf1.md` is rewritten (AD-22, the table of the 4 checks). The wording-test record is story 10.3.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-33 | The judge body | 4 sections, no Read step, no confidence, no numbered procedure, a why of at most 25 words, no fix | Read |
| E01-REQ-34 | The frontmatter | `laminarCheck` with the id PF1, the type `generic-abstraction`, the sends and the `requires` of AD-7; Haiku at low effort; no tools | Read |

Verify: Read the judge file against AD-22 and the table of the 4 checks and the book sentences it quotes; the builder runs no wording test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-18, AD-22
- source — docs/records/decisions.md, D427, D431, D492, D498, D511

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.3 (wording-test record) and story 10.17 (3 runs of the judges); story 10.1 for the rules checks, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the PostToolUse rules check errors "Cannot read properties of undefined (reading 'length')" on the new body form: body-form, words-entries and quotes checks need the new form
  - vocabulary row 'child' needs the abstraction sense
  - body was sent back once to trim from about 700 to 500 words; it stands at 497
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.2 of epic step-engine replaces the PF1 judge file. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.2 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
