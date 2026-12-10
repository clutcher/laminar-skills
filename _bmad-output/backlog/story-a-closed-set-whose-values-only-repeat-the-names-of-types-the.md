---
id: 120
type: story
title: "A closed set whose values only repeat the names of types the code declares"
parent: backlog
after: []
hitl: false
risk: low
---

# A closed set whose values only repeat the names of types the code declares

## Description

An enum with 1 value for each generated carrier client was read to find the client, so the list of clients stands twice: as types and as enum values. The wording that fits is that a closed set whose values only repeat the names of types the code declares holds that list a second time, and the code keys by the type itself. Rule whether a text of the classes reference and the matching judge should say it, and where it stands against the rules on a closed set of story 2.19.

## Requirements

Verify: Done when a ruling in the decisions record says whether the text is added, and where it is added, a case with an enum of 1 value for each generated client is a finding, its twin keyed by the client class is clean, and the changed text has passed its wording A/B.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- source — .workspace/plans/2026-12-10-pretend-domain-types-fix-table-summary.md, F03
- source — .workspace/plans/2026-12-10-pretend-domain-types-eval-coverage.md, row F03

## Notes

- 2026-12-11: filed from story 2.19; status draft. Eval coverage of story 2.19 marks it out of scope until this ticket is filed.
