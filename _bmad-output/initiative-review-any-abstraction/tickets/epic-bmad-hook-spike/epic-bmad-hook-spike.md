---
type: epic
title: "The BMad hook spike"
parent: initiative-review-any-abstraction
covers: [CAP-7]
invariants: [INV-1, INV-2, INV-11, INV-12]
sources: [docs/records/decisions.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: false
---

# The BMad hook spike

## Description

E06 of the PRD. The BMad architect calls the guide and the review at its own steps through BMad customization only (D435). The hook is designed and tried once on 1 fictional brief before the release, even if the guide does not ship.

## Outcome

The maintainer knows which seam of the BMad customization runs the review after an architecture document closes, and the architect calls the review on 1 fictional brief.

## Done when

- The architect calls the review at the end of its workflow on 1 fictional brief, and reopens the document on the findings.
- The 3 seams of the architecture are tried in order, and the first that works is recorded with the cost of 1 hooked run.
- No file of BMad outside `_bmad/custom/` changes.

## Boundaries

- Non-goal: a change of BMad outside its customization (D435).
- Non-goal: the guide itself (epic design-guide).
- Touch point: the BMad architect workflow and its customization; owner: BMad.

## References

- parent — _bmad-output/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E06
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15
- source — docs/records/decisions.md, D435

## Notes

- Open for the party review: AD-15 is PROPOSED: the hook is 2 entries in `_bmad/custom/`, and the spike tries 3 seams in order (OQ-3).
- Waits on a ruling of its own in the decisions record before this repository adds any file under `_bmad/custom/`, by AGENTS.md, section Subagents, plans and records.
