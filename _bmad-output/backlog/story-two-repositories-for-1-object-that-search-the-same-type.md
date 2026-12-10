---
id: 121
type: story
title: "Two repositories for 1 object that search the same type"
parent: backlog
after: []
hitl: false
risk: low
---

# Two repositories for 1 object that search the same type

## Description

A review comment on a real change asked why the code splits the repository of an object into 2, one for the object and one for its detail read, when both work with the same object and search it. No text of the plugin speaks on 2 repositories of 1 object. It is not an invented domain type, so story 2.19 left it out. Inspect how the plugin treats 2 repositories or 2 read types of 1 object today and rule whether a text should change.

## Requirements

Verify: Done when a ruling in the decisions record says whether the plugin should flag 2 repositories of 1 object, an eval case holds the shape in both directions if a text changes, and a changed text has passed its wording A/B or design case run.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- source — .workspace/plans/2026-12-10-pretend-domain-types-eval-coverage.md, row J02

## Notes

- 2026-12-11: filed from story 2.19; status draft.
