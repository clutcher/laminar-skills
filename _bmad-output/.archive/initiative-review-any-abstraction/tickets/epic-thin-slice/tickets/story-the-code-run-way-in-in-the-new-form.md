---
id: 29
type: story
title: "The code-run way in in the new form"
parent: epic-thin-slice
covers: [E01-REQ-19]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The code-run way in in the new form

## Description

Step 12 of the order of work, last because no gate of the release reads it: the way in from a prepared run folder of the code review writes the abstractions file in the new form with the type `generic-abstraction`, as a test of the form.

## Requirements

- **E01-REQ-19 — Way in from a code run:** WHEN a prepared run folder of the code review is given, the code-run way in shall write the abstractions file in the new form with the type `generic-abstraction`, outside the release gate.

## Invariants & Boundaries

- Binding invariants: `INV-10`
- Must not change: the code review and its run folders, which the way in reads only.
- Fixed by a ruling: the type is `generic-abstraction` for every abstraction in the first release (D503); the move of the code review onto this engine is decided later (D501).
- Fixed by the architecture: `extract/code-run/*` is slimmed outside the release gate.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-19 | The code-run files | They write version 2 with the type `generic-abstraction` and no kind | Read |

Verify: Read the code-run files and their tests against AD-2; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2
- source — docs/records/decisions.md, D501, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (CodeRunStep is untested), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - SKILL.md, reference.md and abstraction-model.md need sentences for the 4th source form
  - vocabulary rows source form (row 663), code run (665), part form (655) and the new identifiers
  - CLASS maps to class-scale and METHOD to method-scale (D503; the story said generic-abstraction): generic checks match every type
- 2026-12-30 — Open: the tests pass and the full checklist ran clean on the released content of 0.80.3, but no line records the read that the Verify line names.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read that the Verify line names.
