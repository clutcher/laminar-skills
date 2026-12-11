---
id: 3
type: story
title: "A project leaves out a rule by its id and scope"
parent: epic-extraction-and-coverage
after: [1, "7.5"]
refined: false
hitl: false
---

# A project leaves out a rule by its id and scope

## Description

The generic review reports a heading of a fixed template like any other name, and a project switches a rule off by its id and scope through an Overrides line of its project conventions. The review prints each such finding apart and never drops it.

## Requirements

Verify: Done when a project convention removes the findings of 1 rule on the headings of a fixed template, the report lists them apart under the convention line, and the skill itself holds no rule for it.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR9, FR20
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-13
- source — docs/records/decisions.md, D430, D273

## Notes

- Open for the party review: AD-13 is PROPOSED: the Overrides line stands in the conventions folder a project already has, with a rule id, kinds and an item id prefix, and the engine reads it with a reader of its own.
