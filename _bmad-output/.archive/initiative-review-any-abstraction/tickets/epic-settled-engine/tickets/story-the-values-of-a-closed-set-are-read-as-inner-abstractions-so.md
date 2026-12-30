---
id: 14
type: story
title: "The values of a closed set are read as inner abstractions, so UP judges them"
parent: epic-settled-engine
covers: [E15-REQ-17]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: high
---

# The values of a closed set are read as inner abstractions, so UP judges them

## Description

Each value of a closed set becomes an inner abstraction with its description as its visible part, so the unnamed part script judges the values as a list and reports a value that belongs to another part. No question and no id is new.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/: GraphQLReader.mjs and the reader of class diagrams

**Depends on:** nothing. **May run beside:** 15.1 to 15.13, 15.26, 15.28, 15.29. Story 15.27 follows, because it applies the same rule to OpenAPI.

## Requirements

- **E15-REQ-17 — A value of another part:** The script of the unnamed part failure shall judge the values of a closed set as a list and report a value that belongs to another part (D524 o).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-17 | A GraphQL `enum` and an `enum` of a class diagram | Each value an inner abstraction, its line still a statement of the set | Run by hand at no model cost |
| Equal names | 2 sets with 1 equal value | 2 inner abstractions, none joined | Run by hand |
| 1 value | A set with 1 value | No UP call | `plan` |

Verify: Done when a GraphQL enum and a class diagram enum give their values as inner abstractions.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 14 and 15
- source — docs/records/decisions.md, D524

## Notes

- Values in a cell or a sentence, a `CHECK` of SQL and the states of a state diagram are not read.
- An unknown case is no finding by its name (D443); 2 clean eval cases test it.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `.claude/skills/run-checklist/tests/abstraction-review/closed-set-values.test.mjs` makes the values of a GraphQL enum and of a class diagram enum inner abstractions; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
