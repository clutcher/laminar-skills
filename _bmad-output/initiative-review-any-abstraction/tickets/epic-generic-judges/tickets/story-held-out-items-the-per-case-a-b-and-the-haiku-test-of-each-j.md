---
id: 8
type: story
title: "Held-out items, the per-case A/B and the Haiku test of each judge"
parent: epic-generic-judges
after: [2, 3, 4, 6]
refined: false
hitl: false
---

# Held-out items, the per-case A/B and the Haiku test of each judge

## Description

Each generic judge has held-out items from its start, passes a per-case A/B after the verify stage, and moves to Haiku alone only after it matches Sonnet on held-out items it was not tuned on.

## Requirements

Verify: Done when each judge of the epic has held-out items, each passes its per-case A/B after the verify stage in at least 2 of 3 runs, and the Haiku test result of each judge is recorded.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-generic-judges/epic-generic-judges.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR26, NFR3, NFR4, OKR-8, OKR-9
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-18
- source — docs/records/decisions.md, D335, D265, D143

## Notes

- Open for the party review: AD-18 is PROPOSED: every judge starts on Sonnet and moves to Haiku alone, by its own frontmatter, and effort is no lever in an A/B (D335).
- Open question: the bands of OKR-8 and OKR-9 (OQ-13), for the maintainer.
