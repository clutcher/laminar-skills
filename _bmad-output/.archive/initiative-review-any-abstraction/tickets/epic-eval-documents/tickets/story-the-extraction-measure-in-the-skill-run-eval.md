---
id: 5
type: story
title: "The extraction measure in the skill run-eval"
parent: epic-eval-documents
covers: [E04-REQ-14]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [4, "7.18"]
refined: true
hitl: false
risk: medium
---

# The extraction measure in the skill run-eval

## Description

A script of the skill `run-eval` reads `abstractions.json` and `expected-abstractions.md` of a document and gives the recall by name and lines, the count of abstractions with no expected match, and the stability over 3 extractions; the script part of the extraction is measured at no model cost, the Haiku extractor over 3 paid extractions in phase 2.

## Requirements

- **E04-REQ-14 — Extraction measure:** The skill `run-eval` shall hold a script that gives, per document, the share of expected abstractions found by name and lines, the count of extracted abstractions with no expected match, and the stability of the ids and spans over 3 extractions, at no model cost for the script part (OKR-13).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the grade of the code review cases.
- Fixed by a ruling: the extractor is measured apart from the judges (D508); an agent moves to a larger model only where its own measure fails after 1 fix of its body (D498).
- Fixed by the architecture: the script and its tests on hand-made files, in `.claude/skills/run-eval/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-14 | A hand-made abstractions file and expected list | The script gives the recall, the unmatched count and the stability | Read of the tests |

Verify: Read the script and its tests against the section The extraction measure; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5, AD-24
- source — docs/records/decisions.md, D498, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 4f6b9c1d.
- Run owed in phase 2: story 10.14 (extraction measure on every eval document) and story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - rule-line case counts as rulesOnTheirOwnAbstraction, not decided
  - vocabulary rows frozen abstractions file, extraction measure, unmatched abstraction, rule on its own abstraction, lineRanges and the identifiers
- Decision: 2026-12-24 — D523: the measure reads the abstractions file of version 4 that the scripts and the text questions write, and no extractor return; story 14.9 changes its stage labels.
- 2026-12-30 — stays open: story 10.14, the extraction measure on every eval document, is not done. The tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. What is still open moved to epic-most-findings-of-a-document-are-right/story 7.8.
