---
id: 4
type: story
title: "The cache-read-share gate fails on the deployed 0.79.0 run"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
---

# The cache-read-share gate fails on the deployed 0.79.0 run

## Description

The share of cache reads in the input of a run stays below the bar of the gate in `grade.mjs` on runs of the deployed version, as on earlier runs, and no decision says whether the bar, the measure or the runs are at fault.

## Requirements

Verify: Done when the cause is found and a ruling is recorded: the bar changes, the measure changes, or the gate reads as a note only.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because it improves the review suite and its gates, which the one-shot measure does not read)
- 2026-12-30: left open. Missing: the cause and a ruling. The cache-read floor still stands in `reset-budgets.mjs`.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.18, by D526 (a).
