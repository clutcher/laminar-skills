---
id: 7
type: story
title: "The rule and the guard of the frozen abstractions file"
parent: epic-eval-documents
covers: [E04-REQ-16]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: medium
---

# The rule and the guard of the frozen abstractions file

## Description

The eval README rules that each case holds 1 reviewed `abstractions.json`, the same on every run, and a script at no model cost fails a judge run of a case that has none, so the flip measure never reads a fresh extraction.

## Requirements

- **E04-REQ-16 — Frozen abstractions file:** The eval README shall rule that each case folder holds 1 reviewed `abstractions.json`, written after the extraction measure, that every judge run of the case reads with `abstractions --abstractions`, and a script at no model cost shall fail a judge run of a case that has none (D508, AD-24).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the files of the cases that stay as written.
- Fixed by a ruling: the flip measure reads 1 reviewed abstractions file per eval case (D508); the file is written in phase 2 after the extraction measure (D495).
- Fixed by the architecture, section The frozen abstractions file: every judge run reads it with `abstractions --abstractions`, and the expected and forbidden lines name ids of that file.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-16 | The README of the evals | It rules the frozen file, its reviewer and its use | Read |
| E04-REQ-16 | A case folder with no `abstractions.json` | The guard fails the judge run | Read of the tests |

Verify: Read the README and the guard script against the section The frozen abstractions file; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-24
- source — docs/records/decisions.md, D501, D511, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 4f6b9c1d.
- Run owed in phase 2: story 10.16 (frozen files) and story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the guard is not wired into a suite driver (phase 2 or 7.28)
  - vocabulary rows frozen abstractions file and the identifiers
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.10 of epic step-engine replaces the guard of a judge run, which now asks steps. The text above stays as the record of what was written.
- 2026-12-30 — stays open: story 10.16, the frozen abstractions files, is not done: no case folder holds `abstractions.json`. The tests pass.
- 2026-12-30 — `after` no longer names story 5.3, which is dropped; story 13.11 of epic step-engine holds its work and is done.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-most-findings-of-a-document-are-right/story 7.13.
