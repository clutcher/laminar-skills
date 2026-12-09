---
id: 18
type: story
title: "Triage the open items of the compare-10 closing reviews"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
---

# Triage the open items of the compare-10 closing reviews

## Description

The closing reviews of the last compare run left 4 findings that escaped every check of the run and 11 that the run caught but left open for the steps its stop skipped. Triage each one: a fault of the plugin that becomes a ticket in general words, a fault of the case, or a finding that holds. The per-item list stands in the project's local notes of the reference case, under `.workspace/projects/<project>/notes/`.

## Requirements

Verify: Done when each of the 15 items has a ruling, and each fault of the plugin stands as a ticket in general words.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- Triage hint (not a decision): the items hold client data, so the ticket names no item.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
