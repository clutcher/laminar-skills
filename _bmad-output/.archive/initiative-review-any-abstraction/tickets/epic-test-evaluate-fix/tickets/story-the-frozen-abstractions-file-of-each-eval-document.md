---
id: 16
type: story
title: "The frozen abstractions file of each eval document"
parent: epic-test-evaluate-fix
covers: [E09-REQ-42]
okrs: [OKR-13]
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [15, "5.7", 42]
refined: true
hitl: true
risk: medium
---

# The frozen abstractions file of each eval document

## Description

After the extraction measure, the abstractions file of each eval document, of version 4, is written into its case folder as `abstractions.json`, checked by a reviewer against `expected-abstractions.md`, with the enclosing abstraction, the inner abstractions, the visible part of the abstraction and the internals of the abstraction of each, and the expected and forbidden lines name its ids, so the flip measure reads the same input on every run.

## Requirements

- **E09-REQ-42 — Frozen abstractions files:** WHEN the extraction measure passes, the abstractions file of each eval document shall be written into its case folder as `abstractions.json`, a reviewer shall check it against `expected-abstractions.md`, and the expected and forbidden lines shall name its ids (D508, AD-24).

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Fixed by a ruling: the flip measure reads 1 reviewed abstractions file per eval case, and the extractor is measured apart from the judges (D508).
- A reviewer checks each file; the lines of the cases are changed to name the ids (E04-REQ-11).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-42 | Each case folder | `abstractions.json` of version 4 stands, a reviewer checked it against the expected list, and the lines name its ids | Read |

Verify: Done when each case folder holds its reviewed `abstractions.json` of version 4 and the guard of story 5.7 passes on every case.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-24
- source — docs/records/decisions.md, D501, D508

## Notes

- Paid runs: none; the file is written from the extraction of story 10.15 and its reading costs $0.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-23 — the reviewer reads the names `customer-api` and `price-list` of the shop group in the frozen file before any eval line on them counts (epic rulings-of-the-write-phase).
- Decision: 2026-12-24 — D519: this story runs on the step engine of epic step-engine, with its 5 commands, and a judge here means a check.
- Decision: 2026-12-24 — D523: the frozen file is of version 4, not 3, and comes from the measure of story 10.15; where this story says version 3, read version 4.
- 2026-12-26: the frozen file is of version 4, also where the text above says 3.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.13, by D526 (a).
