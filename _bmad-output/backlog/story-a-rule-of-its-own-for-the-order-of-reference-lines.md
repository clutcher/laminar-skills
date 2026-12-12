---
id: 36
type: story
title: "A rule of its own for the order of reference lines"
after: []
refined: false
hitl: false
---

# A rule of its own for the order of reference lines

## Description

The order of `prepare/slices/ReferenceOrder.mjs` copies the old substring search. A rule such as call sites first, then each use with its context, is measured on borderline items before it replaces the copy.

## Requirements

Verify: Done when an A/B on borderline items shows no loss.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because cost, stored-run and report form; none changes what is kept after round 1)
