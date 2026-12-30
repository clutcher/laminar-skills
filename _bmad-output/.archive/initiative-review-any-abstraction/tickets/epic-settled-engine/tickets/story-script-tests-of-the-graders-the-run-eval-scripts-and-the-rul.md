---
id: 32
type: story
title: "Script tests of the graders, the run-eval scripts and the rules checks"
parent: epic-settled-engine
covers: [E15-REQ-19]
okrs: []
invariants: [INV-1, INV-2]
context: []
after: [9, 10, 15, 16, 19, 20]
refined: true
hitl: false
risk: medium
---

# Script tests of the graders, the run-eval scripts and the rules checks

## Description

The changes of stories 15.9, 15.10, 15.15, 15.16, 15.19 and 15.20 get their script tests, and tests of removed things in the same files leave. Nothing is run here; story 15.24 runs all tests.

**Files.**

- .claude/skills/run-checklist/tests/rules/, the tests of the graders and of the scripts of run-eval

**Depends on:** 15.9, 15.10, 15.15, 15.16, 15.19, 15.20. **May run beside:** the other test stories 15.23 and 15.30 to 15.32, each in its own test files. A shared fixture file belongs to 1 builder at a time.

## Requirements

- **E15-REQ-19 — Tests written last:** WHEN every other story of this epic is written, the script tests of its requirements shall be written, and none shall run before all are written.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- A test that stores answers uses invented content only.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-19 | Each requirement of these stories that a script can show | A test in the tree, and no test of a removed thing | Read; the run is story 15.24 |

Verify: Done when the tests of stories 15.9, 15.10, 15.15, 15.16, 15.19 and 15.20 stand in the tree.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- source — the verification tables of the stories named above

## Notes

- 2026-12-30 — Done: the tests stand: `.claude/skills/run-checklist/tests/rules/questionAgents.test.mjs`, `.claude/skills/run-checklist/tests/rules/guideRecords.test.mjs`, `.claude/skills/run-checklist/tests/abstraction-review/document-grade.test.mjs`, `.claude/skills/run-checklist/tests/abstraction-review/code-case-grade.test.mjs`, `.claude/skills/run-checklist/tests/abstraction-review/document-grade-held-out.test.mjs`, and `.claude/skills/run-eval/tests/check-run-transcripts.test.mjs` and `compare-engines.test.mjs`, which all pass.
