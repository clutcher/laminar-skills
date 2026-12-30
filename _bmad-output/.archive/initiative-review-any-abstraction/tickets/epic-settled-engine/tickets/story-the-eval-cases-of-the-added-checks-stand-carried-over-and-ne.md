---
id: 29
type: story
title: "The eval cases of the added checks stand, carried over and new"
parent: epic-settled-engine
covers: [E15-REQ-28]
okrs: []
invariants: [INV-7, INV-8, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The eval cases of the added checks stand, carried over and new

## Description

The document cases of section 15 stand: those carried over from the code review suite in another form, the missing ones for each check, and the clean twins of the closed sets and the unknown case. No case of the code review suite changes. A line names the failure and the place, and never a question.

**Files.**

- plugins/laminar/evals/abstraction-review/: new case folders

**Depends on:** nothing. **May run beside:** Every story but 15.15, which changes lines of the same folder; 10.50 and 10.51 add other folders.

## Requirements

- **E15-REQ-28 — Cases of the added checks:** The eval cases that section 15 of the flows names to carry over or as missing shall stand, written fresh in an invented domain, and the publish check shall pass on them.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`, `INV-10`
- Must not change: No file of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-28 | The table of section 15 | Each case to carry over or missing stands with expected or forbidden lines | Read against the table |
| Publish | The new case files | The publish check passes | Skill check-before-push |

Verify: Done when each case that section 15 names for a document stands with its lines and the publish check passes.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 15
- source — docs/records/decisions.md, D524

## Notes

- The architect read cases of both halves of the code suite, so a count on carried cases flatters the questions; a clean measure needs the new ones (phase 2).
- The lines are written by the model of the kind evalCases and confirmed by a person in the review that ends phase 1.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Open: 3 document cases stand and passed the publish check, but no line of them carries over the case `zero-price-summed-into-an-invoice`, which section 15 names.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.9, by D526 (a).
