---
id: 57
type: story
title: "Each field of the code input carries only its own declaration"
parent: epic-test-evaluate-fix
covers: [E09-REQ-101]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: high
---

# Each field of the code input carries only its own declaration

## Description

A field that the code input delivers to a question holds the text of its own declaration and of no other.

## Requirements

- **E09-REQ-101 — Field texts of the code input:** The way in from code shall give each field the text of its own declaration only.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-101 | A source file with several fields | Each field with its own declaration only | Script test |

Verify: Done when a script test shows that each field carries only its own declaration.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- A fix is in work on 2026-12-26.
