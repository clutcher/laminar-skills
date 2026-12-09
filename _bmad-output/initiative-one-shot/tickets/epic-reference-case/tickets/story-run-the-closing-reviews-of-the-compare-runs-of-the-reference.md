---
id: 2
type: story
title: "Run the closing reviews of the compare runs of the reference case"
parent: epic-reference-case
after: [1]
refined: false
hitl: false
---

# Run the closing reviews of the compare runs of the reference case

## Description

The review runs on the final code of each leg of the compare runs, so each leg ends with its count of kept findings.

## Requirements

Verify: Done when each leg has its closing review stored in the project folder.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-reference-case/epic-reference-case.md

## Notes

- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- Result: 2026-12-07 — both closing reviews ran on 69 files and left 22 items open: 4 escaped every check of the run, 11 were caught and wait for steps the stop skipped, 5 are outside the change, 2 are wrong.
