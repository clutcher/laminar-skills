---
id: 22
type: story
title: "Run the full one-shot runs of the reference case"
parent: epic-release-0-80-0
after: [9]
refined: false
hitl: false
---

# Run the full one-shot runs of the reference case

## Description

The goal of the one-shot work is 0 findings in 1 pass on the reference case, with the review as it is now. Run the 3 full one-shot runs of the reference case and grade each with the one-shot grader; the entry runs and the regrades stay local.

## Requirements

Verify: Done when the 3 full runs are graded and their kept findings are counted against the goal of 0.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- 2026-12-12: this story also reads the tokens of the check after the ceiling in its full one-shot runs and sets them against the 3.7M subagent tokens of story 2.21, because the paired run of 2.21 reached no check after the ceiling in either arm.
