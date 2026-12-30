---
id: 50
type: story
title: "Generic lists stand as eval cases"
parent: epic-test-evaluate-fix
covers: [E15-REQ-21, E09-REQ-80]
okrs: []
invariants: [INV-1, INV-2, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: medium
---

# Generic lists stand as eval cases

## Description

Lists from daily life, such as the rooms of a home, the sections of a manual or a menu, stand as eval cases with a verdict on each. They show whether the questions know abstractions or only code. An author who has not seen the questions writes them, and the maintainer gives the verdict on each list.

**Files.**

- plugins/laminar/evals/abstraction-review/: new case folders of generic lists

**Depends on:** nothing. **May run beside:** Every story. Its cases use invented content only.

## Requirements

- **E15-REQ-21 — Fresh eval cases:** Every new eval case shall be written fresh in an invented shop or home, and the publish check of the skill check-before-push shall pass on it before its commit is pushed.
- **E09-REQ-80 — Generic lists as cases:** Lists that come from no code and no design document, such as the rooms of a home, shall stand as eval cases, half of them failing and half clean, written by an author who has not seen the questions, and results on a list count as provisional until the maintainer has confirmed its verdict.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-7`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-80 | The new cases | Half failing with the details and their part, half clean, none from code or a design document | Read |
| E09-REQ-80 | Each line | The verdict of the maintainer, dated before the first run | Read |
| E15-REQ-21 | The case files | The publish check passes | Skill check-before-push |

Verify: Done when the cases stand in the tree with a verdict on each line, and no run has read them.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1 and 4, for the author of the grade and not of the lists
- source — docs/records/decisions.md, D524

## Notes

- The author reads no question, no script and no result of a test, and no list of an older trial returns.
- The number of lists is chosen with the person who gives the verdicts. At least 1 list has a single detail, and at least 1 has 2 of 1 kind beside other parts (D521 x).
- 2026-12-26: moved from phase 1, because each list needs the verdict of the maintainer. Story 10.42 is the first that needs it.
- 2026-12-26: the maintainer confirms the new lines; results on them count as provisional until then, so no story waits for the confirming.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
