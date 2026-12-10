---
id: 117
type: story
title: "A prepare-step script fact that no other use of a type exists, for the carrier entry of the class judge"
parent: backlog
after: []
hitl: false
risk: medium
---

# A prepare-step script fact that no other use of a type exists, for the carrier entry of the class judge

## Description

The carrier entry of the class judge keeps its condition that the code under review shows no other use of the type, and files a finding it cannot confirm at low confidence. The fact that no field, parameter or other method names the type should come from a script of the prepare step, as a fact on the item, so the judge reads it and does not guess. The check never moves to a judge that sees references, because the finding is on the name of the type, which only the class judge judges.

## Requirements

Verify: Done when a script of the prepare step writes the fact for each type of the item, the class judge reads it in the carrier entry, a test of the script covers a type with 1 use and a type with 2, and the 2 carrier eval cases pass in both directions.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- context — docs/records/decisions.md, the rulings of story 2.19 that wait in .workspace/rulings-pending/2026-12-09-story-2-19.md
- source — .workspace/plans/2026-12-10-pretend-domain-types-audit-fixes.md, section 4, the fact `returnedOnlyBy` (A22)

## Notes

- 2026-12-11: filed from story 2.19; status draft.
