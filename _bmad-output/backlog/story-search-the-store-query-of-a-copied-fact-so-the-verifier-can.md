---
id: 116
type: story
title: "Search the store query of a copied fact, so the verifier can drop it where the item does not show the query"
parent: backlog
after: []
hitl: false
risk: medium
---

# Search the store query of a copied fact, so the verifier can drop it where the item does not show the query

## Description

A copied fact that a store query sorts or filters by is a legitimate copy for a performance need. The refuter and the verifier may drop such a finding only where the item quotes the query, and no item shows the query today, so the final stage of the review keeps a finding that the code does not support. Add a search of the code for a store query that reads the field, so the item carries it. Until it is built, the eval case `copied-payment-time-sorted-in-a-store-query` is graded at the judge stage only, and an expected line never rewards the blind spot.

## Requirements

Verify: Done when an item whose field is sorted or filtered by in a store query carries that query, the verifier drops the finding in the case `copied-payment-time-sorted-in-a-store-query` and keeps it in a twin where no query reads the field, and a wording test or review run shows no new forbidden line.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- context — docs/records/decisions.md, the rulings of story 2.19 that wait in .workspace/rulings-pending/2026-12-09-story-2-19.md
- source — .workspace/plans/2026-12-11-pretend-domain-types-diff-review.md, finding I8

## Notes

- 2026-12-11: filed from story 2.19; status draft. It closes the open part of requirement 13 of story 2.19 for the store query.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-30: a stored answer with no second reader is never searched.
