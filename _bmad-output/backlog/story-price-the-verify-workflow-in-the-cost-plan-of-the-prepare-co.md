---
id: 26
type: story
title: "Price the verify workflow in the cost plan of the prepare command"
after: []
refined: false
hitl: false
---

# Price the verify workflow in the cost plan of the prepare command

## Description

The cost plan left out the verify workflow and overstated the judges. Confirm whether the `costPlan` line of the prepare command now prices both, and add the verify term where it does not.

## Requirements

Verify: Done when a re-run of the prepare command on stored run folders matches their measured usage within the stated margin.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because cost, stored-run and report form; none changes what is kept after round 1)
