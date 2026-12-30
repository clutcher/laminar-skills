---
id: 19
type: story
title: "The parser of the requires expression, a subset of CEL"
parent: epic-thin-slice
covers: [E01-REQ-26, E01-REQ-27]
okrs: []
invariants: [INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [17]
refined: true
hitl: false
risk: medium
---

# The parser of the requires expression, a subset of CEL

## Description

Step 3 of the order of work: the parser of the plugin's own, in Node with no dependency, that reads the `requires` expression of a judge and evaluates it over the sent pieces, with a test of each form and each refusal.

## Requirements

- **E01-REQ-26 — Parser forms:** The parser of the `requires` expression shall be written in Node with no dependency, shall read only standard CEL forms, field paths, `&&`, `||`, `!`, brackets, `has(path)` and `size(path)` with a comparison, and shall evaluate them over the sent pieces (D508).
- **E01-REQ-27 — Parser refusals:** IF an expression holds a form outside the subset, a path that is no piece of the table, or a bare field path where a boolean is needed, THEN the parser shall refuse it and name the form, and each form and each refusal shall have a test.

## Invariants & Boundaries

- Binding invariants: `INV-9`
- Must not change: the dependencies of the plugin; the parser takes none (D508).
- Fixed by a ruling: the forms are standard CEL, `has(...)` and `size(...)`, so a CEL reference reads each expression (D508); the earlier form was `count(...)`, which D508 replaces with `size(...)`.
- Fixed by the architecture: `checks/RequiresExpression.mjs` and `checks/RequiresSyntaxStop.mjs`, and the grammar section of the architecture; where it still names `count(...)`, D508 holds.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-26 | The test file of the grammar | Each form of the subset evaluates over a fixture piece set | Read of the tests |
| E01-REQ-27 | The test file of refusals | Each form outside the subset, each unknown path and each bare path as a boolean is refused with its name | Read of the tests |

Verify: Read the parser and its test file against D508 and the grammar of the architecture; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7
- source — docs/records/decisions.md, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (the 44 tests of requires-expression.test.mjs have not run), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - move RequiresSyntaxStop into cli/StopClasses.mjs
  - CheckDeclarations must add the file name to its error
  - hyphenated relation values (flows-to) are not CEL: use underscore later
  - vocabulary rows for the identifiers and for decisionIndex, incoming and outgoing
  - parser needs listPiecesOfTheExpression and a refusal in readRequires for a requires naming incoming.<v> that is not in sends (fold into 7.19 or 7.20)
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.3 of epic step-engine replaces the `requires` parser, which leaves. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.3 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
