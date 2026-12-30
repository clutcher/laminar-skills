---
id: 23
type: story
title: "Script tests of the loader, the calls and the readers"
parent: epic-settled-engine
covers: [E15-REQ-19]
okrs: []
invariants: [INV-1, INV-2]
context: []
after: [1, 2, 3, 14, 25, 26, 27]
refined: true
hitl: false
risk: medium
---

# Script tests of the loader, the calls and the readers

## Description

The changes of stories 15.1 to 15.3, 15.14, 15.25 to 15.27 get their script tests, and tests of removed things in the same files leave. Nothing is run here; story 15.24 runs all tests.

**Files.**

- .claude/skills/run-checklist/tests/abstraction-review/: the test files of the loader, the call builder, the extraction of documents and the REST readers

**Depends on:** 15.1, 15.2, 15.3, 15.14, 15.25, 15.26, 15.27. **May run beside:** the other test stories 15.23 and 15.30 to 15.32, each in its own test files. A shared fixture file belongs to 1 builder at a time.

## Requirements

- **E15-REQ-19 — Tests written last:** WHEN every other story of this epic is written, the script tests of its requirements shall be written, and none shall run before all are written.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- A test that stores answers uses invented content only.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-19 | Each requirement of these stories that a script can show | A test in the tree, and no test of a removed thing | Read; the run is story 15.24 |

Verify: Done when the tests of stories 15.1 to 15.3, 15.14, 15.25 to 15.27 stand in the tree.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- source — the verification tables of the stories named above

## Notes

- 2026-12-30 — Done: the tests stand in `.claude/skills/run-checklist/tests/abstraction-review/`: question-agents, check-folder, narrowed-review-by-failure, placement, closed-set-values, code-run-input, texts-of-the-decider, branches-around-a-message and contract-readers; `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
