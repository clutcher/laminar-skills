---
id: 4
type: story
title: "The change marks of a modified part"
parent: epic-extraction-and-coverage
after: [1]
refined: false
hitl: false
---

# The change marks of a modified part

## Description

An item that changes an existing part shows which parts are unchanged, or is marked partial where its current contents are not known, and a rule that needs the whole never reaches a partial item. The item id stays stable across an edit that renames nothing.

## Requirements

Verify: Done when a fictional document that modifies a part gives items with a change mark or the partial mark, a partial item reaches no judge that needs the whole, and 2 runs of 1 document give the same item ids.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR7, FR21
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-4, AD-6
- source — docs/records/decisions.md, D273

## Notes

- Open for the party review: AD-6 is PROPOSED: each item carries a change mark, a modified item whose current contents the source does not list is partial, and the source of the current contents is the source itself in the first release (OQ-15).
- Open for the party review: AD-4 is PROPOSED: the item id stays stable across an edit that renames no item, moves none to another parent and adds no namesake before it (OQ-10).
