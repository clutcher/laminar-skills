---
id: 10
type: story
title: "The guide follows the questions of the engine"
parent: epic-settled-engine
covers: [E15-REQ-13]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [4, 6, 7, 11, 12, 13]
refined: true
hitl: false
risk: medium
---

# The guide follows the questions of the engine

## Description

The guide holds the question lines and the guide sentences of the settled engine: the flow of the unnamed part failure, the ids and the check names, and no question that left.

**Files.**

- plugins/laminar/skills/abstraction-guide/SKILL.md and references/
- .claude/skills/run-checklist/scripts/checks/guideRecords.mjs

**Depends on:** 15.4, 15.6, 15.7, 15.11, 15.12, 15.13. **May run beside:** 15.5, 15.9, 15.15 to 15.20.

## Requirements

- **E15-REQ-13 — Guide:** The skill `abstraction-guide` shall hold the check ids, the check questions and the guide sentences of the settled engine, and no line of a question agent.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-13 | The guide against the scripts of the failures | Every check id, check question and guide sentence is equal, and no line of an agent file stands in the guide | Rules check `guide-records`, run by hand |

Verify: The rules check guide-records reports nothing.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 4 to 6
- source — docs/records/decisions.md, D524

## Notes

- The guide holds the question lines of FF, LI and LD too, so no other story edits it.
- The guide holds no rule narrower than the book and names a part that the book does not state as the review's own (INV-7).
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `node .claude/skills/run-checklist/scripts/check.mjs --all` reads 21 files for `guide-records` and ends with 0 defects.
