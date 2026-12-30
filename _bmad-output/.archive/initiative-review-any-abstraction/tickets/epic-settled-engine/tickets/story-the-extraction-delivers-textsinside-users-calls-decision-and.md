---
id: 25
type: story
title: "The extraction delivers textsInside, users, calls, decision and decider, and a question can choose by number"
parent: epic-settled-engine
covers: [E15-REQ-24]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [3]
refined: true
hitl: false
risk: medium
---

# The extraction delivers textsInside, users, calls, decision and decider, and a question can choose by number

## Description

The fields `textsInside`, `users`, `calls`, `decision` and `decider` stand on each abstraction that a document gives them for, numbered, each line with its own place. Only a heading gets `textsInside`. A later step gets the numbers that an earlier step chose.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/: the extraction of documents, abstractions/Abstraction.mjs, ask/AbstractionFields.mjs, ask/StageCalls.mjs

**Depends on:** 15.3. **May run beside:** 15.14, 15.26, 15.28, 15.29. It shares the call builder with 15.3 and so follows it.

## Requirements

- **E15-REQ-24 — Fields of the added checks:** The extraction shall deliver `textsInside`, `users`, `calls`, `decision` and `decider`, each line with its own abstraction and place, and a step shall be able to ask only about the numbers that an earlier step chose.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-24 | A stored document with a failure table, a call in a diagram and a column `owner` | Each field with the places of its lines | Run by hand at no model cost |
| Chosen numbers | A stored answer that names 1 of 3 numbers | The next call holds that number, and `plan` bounds all 3 | Run by hand with stored or fake answers, at no model cost |

Verify: Done when a stored document gives each new field with its places and a plan shows a later step bounded by the chosen numbers.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 15
- source — docs/records/decisions.md, D524

## Notes

- The names of the fields are a proposal of the architecture; a builder keeps them unless the architect changes them.
- The same fields from code are story 15.21.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the stored plans of the run of the eval documents of release 0.80.3 (pull request 16; grades local, not published) hold `textsInside`, `users`, `calls`, `decision` and `decider` with their places, and `.claude/skills/run-checklist/tests/abstraction-review/placement.test.mjs` shows a later step bounded by the chosen numbers.
