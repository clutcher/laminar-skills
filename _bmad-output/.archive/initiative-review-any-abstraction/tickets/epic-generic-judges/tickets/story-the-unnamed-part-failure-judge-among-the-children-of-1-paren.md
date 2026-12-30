---
id: 6
type: story
title: "The Unnamed Part Failure judge among the children of 1 parent"
parent: epic-generic-judges
covers: [E03-REQ-11, E03-REQ-12]
okrs: []
invariants: [INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The Unnamed Part Failure judge among the children of 1 parent

## Description

1 call judges the children of 1 parent for Unnamed Part Failure on 1 level inside that parent, and no rule compares the naming dimension of 2 parents. Two parents may name their children on different dimensions, and both are simple.

## Requirements

- **E03-REQ-11 — Children of 1 parent:** The Unnamed Part Failure check shall run 1 call for each parent, with the children of that parent.
- **E03-REQ-11 — Record and own file:** The check UP1 shall have its own judge file (D492), and its record shall declare `Needs all: name`, `Needs any: contents`, `Minimum parts: none`, `Partial contents: skip`, `Unit: children` and `Kinds: any` (D493, AD-8).
- **E03-REQ-11 — Call and procedure:** The call shall hold the parent, its children that are not removed and its `contentsText`; the body shall write the name of the parent and its boundary, give 1 written answer per child, or per statement of the text where the parent has no child, in the order of the source, ask "what is it for?" where the answer is not immediate, and report the children read up to the first detail, with their answers, in `belongingAnswers` (D493).
- **E03-REQ-11 — Whole only:** The record shall skip partial contents, so a partial parent reaches no call of this check.
- **E03-REQ-12 — Two parents:** No rule shall compare the naming dimension of 2 parents.
- **E03-REQ-12 — Failure only:** The judge body shall name no direction and no fix, and shall name no principle as its frame.

## Invariants & Boundaries

- Binding invariants: `INV-8` (framed by failure), `INV-9` (absence is no defect)
- Must not change: the judge bodies of the code review, and the form of the records that story 7.5 builds.
- Fixed by a ruling: this story judges Unnamed Part Failure among the children of 1 parent, and the earlier story 4.5 is merged into it (D426, OQ-17).
- Fixed by a ruling (D493, AD-8): the unit `children`, 1 call for each parent with the children of that parent, and the needs and the procedure of UP1; rejected by the architecture: 1 call per child, which loses the name of the whole that each answer needs. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-11 | A fixture parent with 4 children | 1 call with the 4 children | Test at no model cost |
| E03-REQ-12 | The judge body | No rule that compares 2 parents | Read |
| E03-REQ-11 | A partial parent | No call of this check | Test at no model cost |

Verify: Read the judge body for the frame of its question and against the procedure of the architecture, and read the match tests on the fixture parents, which are written to give the stated calls. The builder runs no test (D495); story 10.1 runs them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR12, FR15
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7, AD-8
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-review-any-abstraction.md, section 3, story 4.6
- source — docs/records/decisions.md, D335, D426, D467, D474, D492, D511

## Notes

- Paid runs: none; the wording-test record is story 10.3 and the run is story 10.4 (D495).
- Settled by D426 (OQ-17): the check is framed by the cognitive failure and never by a principle (INV-8).
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 4.9, which rewrites the UP1 judge on Haiku with a declaration in its frontmatter (D498, D501, D511).
