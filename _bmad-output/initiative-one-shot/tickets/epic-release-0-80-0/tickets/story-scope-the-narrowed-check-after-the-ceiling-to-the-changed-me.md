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
- 2026-12-12 build, at no model cost: the prepare command of the skill `review` takes `--paths file#method#method` and then reads only those methods and their locals of that file, with every judge of the class; the paths command of the skill `design` takes `--members` and prints a file whose classes the round changed only by methods in that form, and the procedure step 6 names it for the check after the ceiling. A renamed or removed method, a caller and an open item stay whole files. Gate: the default output of the paths command is equal on the 86 stored pairs of shape models. The design-case run of the ticket (about $11) waits for the go of the session.
- 2026-12-12 outcome: done. Ships without a paired token run, by the ruling of 2026-12-12: the narrowed check runs only after the ceiling, its default output is identical on 86 stored pairs, and its script tests pass. The 1 paired run of the design case (report `.workspace/reports/2026-12-12-story-2-21-run.md`, local and not tracked), measured cost $9.69 under the stop of $22, reached no check after the ceiling in either arm, so `--members` was never used and the 3.7M figure has no counterpart. The tokens of the check after the ceiling are read in the full one-shot runs of story 2.22, against the 3.7M of this ticket.
