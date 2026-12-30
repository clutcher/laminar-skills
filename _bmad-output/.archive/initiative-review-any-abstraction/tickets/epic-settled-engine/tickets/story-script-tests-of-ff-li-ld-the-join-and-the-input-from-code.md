---
id: 31
type: story
title: "Script tests of FF, LI, LD, the join and the input from code"
parent: epic-settled-engine
covers: [E15-REQ-19]
okrs: []
invariants: [INV-1, INV-2]
context: []
after: [11, 12, 13, 21, 28]
refined: true
hitl: false
risk: medium
---

# Script tests of FF, LI, LD, the join and the input from code

## Description

The changes of stories 15.11 to 15.13, 15.21 and 15.28 get their script tests, and tests of removed things in the same files leave. Nothing is run here; story 15.24 runs all tests.

**Files.**

- .claude/skills/run-checklist/tests/abstraction-review/: the test files of the 3 added checks, the join and the report, and the way in from code

**Depends on:** 15.11, 15.12, 15.13, 15.21, 15.28. **May run beside:** the other test stories 15.23 and 15.30 to 15.32, each in its own test files. A shared fixture file belongs to 1 builder at a time.

## Requirements

- **E15-REQ-19 — Tests written last:** WHEN every other story of this epic is written, the script tests of its requirements shall be written, and none shall run before all are written.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- A test that stores answers uses invented content only.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-19 | Each requirement of these stories that a script can show | A test in the tree, and no test of a removed thing | Read; the run is story 15.24 |

Verify: Done when the tests of stories 15.11 to 15.13, 15.21 and 15.28 stand in the tree.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- source — the verification tables of the stories named above

## Notes

- 2026-12-30 — Done: the tests stand in `.claude/skills/run-checklist/tests/abstraction-review/`: failure-told-as-success, rule-in-the-wrong-part, one-request-for-each-item, code-run-input, sources-of-a-review-by-failure, finding-join and report-entries; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
