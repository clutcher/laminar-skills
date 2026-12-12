---
id: 35
type: story
title: "Small defects of stored and rendered runs"
after: []
refined: false
hitl: false
---

# Small defects of stored and rendered runs

## Description

Stored verdicts keyed by the lead row id instead of the group id, so a regrouped old run keeps its verdicts; a mark such as `joinedFrom` in `merge.json`; and retired check ids printed by name in the Rejected section.

## Requirements

Verify: Done when each lands with a script test or is ruled not worth it.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because cost, stored-run and report form; none changes what is kept after round 1)
