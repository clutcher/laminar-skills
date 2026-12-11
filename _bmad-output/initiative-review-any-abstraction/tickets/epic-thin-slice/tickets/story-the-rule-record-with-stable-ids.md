---
id: 5
type: story
title: "The rule record with stable ids"
parent: epic-thin-slice
after: [1]
refined: false
hitl: false
---

# The rule record with stable ids

## Description

Each rule is 1 agent file whose frontmatter holds the record: a stable id, its tier, the inputs it needs, its procedure and the book sentence it rests on. 1 record feeds the judge, the guide, the findings and the project conventions, and the rules-as-data part of backlog 84 is folded in here.

## Requirements

Verify: Done when a script reads the record of the Prediction Failure judge and lists its id, tier, needed inputs and book sentence, an id is never reused, and a record of tier narrower with no recorded ruling is refused.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR13, FR19, FR20
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7
- related — _bmad-output/backlog/story-a-redo-of-the-conventions-architecture.md
- source — docs/records/decisions.md, D436

## Notes

- Open for the party review: AD-7 is PROPOSED (OQ-5): the judge agent file is the rule record, with the key rule in its frontmatter, and the spike of this story checks that Claude Code and GitHub Copilot CLI load an agent file with that key; where one does not, the record moves into a fenced block at the end of the body.
- Open for the party review: disagreement 4 of the architecture with the PRD: FR19 and the brief describe the rule record as its own record beside the judge, and the architecture makes the judge agent file the record.
- Backlog 84 keeps the conventions hook, the validation command and the code-style side; only the rules-as-data part with ids and tiers is built here.
