---
id: 21
type: story
title: "Scope the narrowed check after the ceiling to the changed members"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: medium
---

# Scope the narrowed check after the ceiling to the changed members

## Description

The narrowed check that runs after the ceiling of the shape runs takes `--paths` by file, so it judges every method of the file again, not only the changed member, and raises new items on code that earlier runs passed. Cost data for the 0.80.0 cost work: a small Python change (1 script, 1 helper class and its tests) used about 3.7M subagent tokens over 3 shape runs and 1 check after the ceiling, and that check raised 5 new items on members the earlier runs had passed. Proposed fix: scope the narrowed check by member, so it judges only the members the last run changed.

## Requirements

Verify: Done when a design case run shows the check after the ceiling judging only the changed members, and its token use is recorded beside the figures above.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
