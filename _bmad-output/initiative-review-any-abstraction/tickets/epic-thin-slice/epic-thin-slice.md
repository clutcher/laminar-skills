---
type: epic
title: "Thin slice: Prediction Failure end to end"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-12]
sources: [docs/records/decisions.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: false
---

# Thin slice: Prediction Failure end to end

## Description

E01 of the PRD. The first buildable unit is 1 rule end to end, so the extraction and the invented names are measured with 1 judge before 5 judges multiply the cost. It builds the Abstraction item, the rule record with stable ids, the document extractor on 2 to 3 fictional documents with a thin coverage report, the match of the judge by declared inputs, the generic Prediction Failure judge, the generic refuter and verifier, the report and the migration test.

## Outcome

The maintainer runs 1 graded review of 3 fictional documents that keeps the planted Prediction Failures, keeps nothing on the simple forms and nothing on an invented name, lists every stated part in a coverage report, and records its measured cost per stage.

## Done when

- 1 graded run on the 3 fictional documents keeps the planted Prediction Failures after the verify stage, with 0 findings on the simple forms and 0 findings on an invented name.
- The coverage report of each document lists every stated part as entered or left out with a reason, and the measured cost of the run stands per stage against the trial numbers.
- The migration test records the share of the expected Prediction Failure findings of today's method judge cases that the generic judge finds on code-kind items.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D429, INV-10); the engine stands beside the code review (AD-1).
- Non-goal: the 4 other judges, the full part forms of the extractor, the guide and the hook.
- Touch point: the 3 neutral helpers of the code review that the engine imports by relative path, read only; owner: the code review.

## References

- parent — _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E01
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The thin slice E01
- source — docs/records/decisions.md, D426, D429, D432, D433, D436, D437

## Notes

- Open for the party review: every AD of the architecture is PROPOSED, and AD-1 (a new engine beside the code review, OQ-1), AD-9 (no presence screen) and AD-17 (the cost plan counts every stage) shape this epic.
- Open for the party review: disagreements 1, 2, 5 and 6 of the architecture with the PRD touch this epic: the call-site judge of OKR-12, the thin coverage report moved from E02 into E01, the dropped screen, and OKR-7 Good against the estimate of about $6.27 for 5 judges.
- Open question: the bands of the OKRs (OQ-13) and the compare of plan estimates with measured cost (OQ-14), for the maintainer.
- Decision: 2026-12-10 — the epic is the cut of the PRD map E01, and it draws its stories from the earlier epics abstraction-model, generic-judges (the Prediction Failure judge and the run) and eval-documents.
