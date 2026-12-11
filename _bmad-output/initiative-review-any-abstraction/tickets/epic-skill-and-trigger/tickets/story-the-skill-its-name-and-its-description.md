---
id: 1
type: story
title: "The skill, its name and its description"
parent: epic-skill-and-trigger
after: [3]
refined: false
hitl: false
---

# The skill, its name and its description

## Description

The review skill has a name and a description, and a trigger eval of prompts such as "review this architecture document" shows that it starts on them. The description is drafted during the thin slice.

## Requirements

Verify: Done when the trigger eval passes on its should-start and should-not-start prompts.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, CAP-6
- source — docs/records/decisions.md, D426, D432

## Notes

- Open question: the names of the 2 skills; "plan check" is a retired word, and each new name needs a vocabulary row (OQ-2), for the maintainer.
- Open question: whether the trigger eval leaves the first release, which the PRD lists as a candidate to cut (OQ-12), for the maintainer.
