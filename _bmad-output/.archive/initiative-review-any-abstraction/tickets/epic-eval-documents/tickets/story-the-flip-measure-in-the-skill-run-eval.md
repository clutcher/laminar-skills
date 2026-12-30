---
id: 6
type: story
title: "The flip measure in the skill run-eval"
parent: epic-eval-documents
covers: [E04-REQ-15]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.26"]
refined: true
hitl: false
risk: medium
---

# The flip measure in the skill run-eval

## Description

A script `flip-measure.mjs` of the skill `run-eval` reads the 3 `results.json` files of 1 document and writes, per judge, the flips and the warnings of the section The flip measure, at no model cost.

## Requirements

- **E04-REQ-15 — Flip measure:** The skill `run-eval` shall hold the script `flip-measure.mjs` that reads the 3 `results.json` files of 1 document and writes, per judge, the pairs of abstraction id and check id whose result is not the same in all 3 runs, a `dropped` against a `fail` counting as a flip, and the pairs whose evidence differs as a warning (OKR-8, D501).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`
- Must not change: the grade story 7.28.
- Fixed by a ruling: a judge is stable only with 0 flips over 3 runs of the whole eval suite, held-out parts included (D501); a `dropped` against a `fail` is a flip because the report differs.
- Fixed by the architecture: the unit is the pair of abstraction id and check id; the result is `pass`, `fail`, `dropped` with its reason or `unsent`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-15 | 3 hand-made results files | The script lists each flip and each evidence-only difference per judge | Read of the tests |

Verify: Read the script and its tests against the section The flip measure; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-eval-documents/epic-eval-documents.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-24
- source — docs/records/decisions.md, D501, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 4f6b9c1d.
- Run owed in phase 2: story 10.17 (flip count over 3 runs) and story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - flip states are pass, fail, dropped, unsent, absent; absent counts as a flip
  - vocabulary rows flip measure, flip, evidence warning
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.10 of epic step-engine replaces the flip measure. The text above stays as the record of what was written.
- Dropped: 2026-12-30 — D519 and D520 replaced the flip measure; story 13.10 of epic step-engine holds the work.
