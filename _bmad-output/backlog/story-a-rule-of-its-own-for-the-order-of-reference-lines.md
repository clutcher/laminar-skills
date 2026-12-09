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

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because cost, stored-run and report form; none changes what is kept after round 1.
