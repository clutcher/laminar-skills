---
id: 3
type: story
title: "Diagnose the compare runs of the reference case against the earlier compare"
parent: epic-reference-case
after: [2]
refined: false
hitl: false
---

# Diagnose the compare runs of the reference case against the earlier compare

## Description

Read the closing reviews of both legs against the earlier compare run, attribute each kept finding to a fault of the design skill, of the review or of the case, and run the churn script of the consistency check on the runs. Each fault of the plugin becomes a ticket in general words.

## Requirements

Verify: Done when every kept finding is attributed, each fault of the plugin stands as a ticket, and the churn rows stand in the project folder.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-reference-case/epic-reference-case.md

## Notes

- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- Result: 2026-12-07 — the diagnosis attributes the items to 8 ranked faults of the plugin (D407), each now a ticket of the release 0.80.0 epic, and the churn script shows 12 of 13 rows as noise of its pairing; the 15 open items are triaged by a ticket of that epic.
