---
id: 22
type: story
title: "Run the full one-shot runs of the reference case"
parent: epic-release-0-80-0
after: [9, 8, 24]
refined: false
hitl: false
---

# Run the full one-shot runs of the reference case

## Description

The goal of the one-shot work is the fix cycle: the review finds issues on existing code, the design plans the fix of all of them, the writers apply it, and the next review keeps 0. Run it on 0.80.0 loaded from the epic branch, never published first. First the fix cycle of the db-scheduler case: a smoke run at $4, then the full run at $130 to $180 with stop at $420. Then the fix cycle of the jobrunr case: first run, setup at $0, then $200 to $365 with stop at $400. Each run needs the go of the person who pays. The 2 design-only reruns are dropped.

## Requirements

Verify: Done when each fix cycle is graded item by item against the first-stage bar, each kept finding marked fixed, wrong, outside the change or attributed to a ticket, and the next review keeps 0 findings or every kept finding is attributed to a ticket.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- 2026-12-12: this story also reads the tokens of the check after the ceiling in its full one-shot runs and sets them against the 3.7M subagent tokens of story 2.21, because the paired run of 2.21 reached no check after the ceiling in either arm.
- 2026-12-12: ruling: the goal is the fix cycle, the final code of a real case is the input and never an oracle, and a wrong finding or one outside the change in the first review never counts against the design; the release is proven before any push.
