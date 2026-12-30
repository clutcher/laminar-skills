---
id: 59
type: story
title: "The faults of the check of the 38 questions against the book are fixed in the texts and scripts"
parent: epic-test-evaluate-fix
covers: [E09-REQ-107]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: high
---

# The faults of the check of the 38 questions against the book are fixed in the texts and scripts

## Description

All 38 questions were checked against the book. The faults of their texts and scripts are fixed before the first paid run.

**Files.** The agent files and scripts of abstraction-review that the 5 reports name (up1.md, up-pf.md, im-ff-li-ld.md, ea.md, tested-earlier.md, local and not published), and their script tests.

## Requirements

- **E09-REQ-107 — Faults of the question check:** Before the first paid run, each fault that the check of the 38 questions against the book found in a text or a script shall be fixed or set aside by a ruling, and a fault that asks a rule narrower than the book shall wait for the book's author.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-107 | Each fault of the 5 reports | Fixed, or set aside with its ruling, or listed as waiting for the book's author | Read against the reports |
| E09-REQ-107 | The changed scripts | The script tests pass | Test run |

Verify: Done when each fault is fixed or set aside by a ruling, and the script tests pass.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- 3 faults of the IM script are fixed (commit 0ab7a66c).
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
