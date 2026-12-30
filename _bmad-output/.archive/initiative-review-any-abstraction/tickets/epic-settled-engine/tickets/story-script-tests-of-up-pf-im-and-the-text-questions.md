---
id: 30
type: story
title: "Script tests of UP, PF, IM and the text questions"
parent: epic-settled-engine
covers: [E15-REQ-19]
okrs: []
invariants: [INV-1, INV-2]
context: []
after: [4, 5, 6, 7, 8]
refined: true
hitl: false
risk: medium
---

# Script tests of UP, PF, IM and the text questions

## Description

The changes of stories 15.4 to 15.8 get their script tests, and tests of removed things in the same files leave. Nothing is run here; story 15.24 runs all tests.

**Files.**

- .claude/skills/run-checklist/tests/abstraction-review/: the test files of UP.mjs, PF.mjs, IM.mjs and the text stages

**Depends on:** 15.4, 15.5, 15.6, 15.7, 15.8. **May run beside:** the other test stories 15.23 and 15.30 to 15.32, each in its own test files. A shared fixture file belongs to 1 builder at a time.

## Requirements

- **E15-REQ-19 — Tests written last:** WHEN every other story of this epic is written, the script tests of its requirements shall be written, and none shall run before all are written.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- A test that stores answers uses invented content only.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-19 | Each requirement of these stories that a script can show | A test in the tree, and no test of a removed thing | Read; the run is story 15.24 |

Verify: Done when the tests of stories 15.4 to 15.8 stand in the tree.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- source — the verification tables of the stories named above

## Notes

- 2026-12-30 — Done: the tests stand in `.claude/skills/run-checklist/tests/abstraction-review/`: unnamed-part-flow, unnamed-part-of-a-class, placement, decision-owners, who-only-adds-its-own and text-questions; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
