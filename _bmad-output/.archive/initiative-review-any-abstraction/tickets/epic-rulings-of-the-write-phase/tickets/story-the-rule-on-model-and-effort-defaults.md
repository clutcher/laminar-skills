---
id: 9
type: story
title: "The rule on model and effort defaults"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-04]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The rule on model and effort defaults

## Description

Section 6 of the rules of the review scripts reads as if every workflow held a map of defaults. Kind of work: maintainer rule (builder B).

## Requirements

- **E12-REQ-04 — One sentence:** Section 6 of `.claude/rules/review-scripts.md` shall state in 1 sentence that `DEFAULT_MODELS` and `DEFAULT_EFFORT` hold for the code review only, and that the review of any abstraction takes model and effort from the frontmatter of each agent file.

## Invariants & Boundaries

- Binding invariants: `INV-1`
- Not covered: no workflow, script or agent file changes, and no new check.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| One sentence | Given section 6 | Then the sentence stands and the rest of the section is unchanged | Read |

Verify: Read the section; no test is written, and the checklist runs in story 10.1.

## Notes

- File: `.claude/rules/review-scripts.md`.
- 2026-12-30 — stays open: section 6 of `.claude/rules/review-scripts.md` no longer holds the sentence on `DEFAULT_MODELS` and `DEFAULT_EFFORT`, the 2 maps are gone, and no ruling is found that replaces E12-REQ-04.
- 2026-12-30 — Dropped, by D526 (a): the 2 maps of defaults that the rule describes are gone.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 9a6b38d1.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces where the default model of a step stands, which is now the loader of the checks. The text above stays as the record of what was written.
