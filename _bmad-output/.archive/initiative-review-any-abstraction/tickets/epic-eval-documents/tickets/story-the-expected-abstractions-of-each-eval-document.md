---
id: 4
type: story
title: "The expected abstractions of each eval document"
parent: epic-eval-documents
covers: [E04-REQ-13]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [1, 2, "7.18"]
refined: true
hitl: false
risk: medium
---

# The expected abstractions of each eval document

## Description

Each case folder gets `expected-abstractions.md`: 1 line for each abstraction that a reader of the document would name, with its name, its lines, its parent and each stated rule and relation, written by a reader of the document and never by the extractor.

## Requirements

- **E04-REQ-13 — Expected abstractions:** Each case folder shall hold `expected-abstractions.md` with 1 line for each abstraction that a reader of the document would name, with its name, its lines, its parent and each stated rule and relation (OKR-13).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the documents; the file lists what a reader names and tunes no extractor.
- Fixed by a ruling: OKR-13 reads the extraction against this list before any judge call, at Passable 90% found and 0 unmatched (PRD, OKR-13; the bands are proposals of OQ-20).
- Fixed by the architecture, section The extraction measure; the published documents stay fictional.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-13 | Each case folder | `expected-abstractions.md` lists name, lines, parent and each rule and relation of each abstraction | Read |

Verify: Read each list against its document; the builder runs no extraction (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5, AD-24
- source — docs/records/decisions.md, D467, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.14 (extraction measure) and story 10.16 (frozen abstractions files), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - heading ranges differ from some old expected lines (architecture-and-data-flows 22-37 against 22-30; enterprise AD-4 78-83 against 78-82): 5.5 matches by overlap or 5.3 aligns
  - 'Lines' column against the '- Lines:' naming for 5.5
  - vocabulary rows expected abstractions, extraction measure, stated rule; the README 'Abstraction items' wording is retired
- Decision: 2026-12-24 — D523: story 14.8 adds the relations, the checking texts, the possible pairs and the not-read lines to the expected files, and reviews their rows against the new heading rule.
- 2026-12-30 — stays open: stories 10.14 and 10.16 of epic test-evaluate-fix are not done, and the read of each list against its document has no record.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-most-findings-of-a-document-are-right/story 7.8.
