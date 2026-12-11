---
id: 1
type: story
title: "The BMad hook spike for the guide and the review"
parent: epic-bmad-hook-spike
after: ["6.3"]
okrs: ["OKR-11"]
refined: false
hitl: false
---

# The BMad hook spike for the guide and the review

## Description

The guide is read before an architecture document is written, and the review runs on the finished document after it closes, through entries in the customization folder of the project only. The spike tries 3 seams in order on 1 fictional brief and keeps the first that works.

## Requirements

Verify: Done when the architect calls the review on 1 fictional brief and reopens the document on the findings, the seam that worked and the cost of 1 hooked run are recorded, and no file of BMad outside its customization folder changed.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-bmad-hook-spike/epic-bmad-hook-spike.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR23, OKR-11
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15
- source — docs/records/decisions.md, D435

## Notes

- Open for the party review: AD-15 is PROPOSED: 2 entries in `_bmad/custom/`, the review through `[workflow] on_complete` of `bmad-facilitate` first, then `persistent_facts` of the architect, then a menu item (OQ-3).
- Waits on a ruling of its own in the decisions record before any file under `_bmad/custom/` of this repository changes, by AGENTS.md, section Subagents, plans and records.
- Where the guide does not ship in the first release, the spike ties only the review entry.
