---
id: 10
type: story
title: "A class whose only fields are function values"
after: []
refined: false
hitl: false
---

# A class whose only fields are function values

## Description

A field that holds only a function holds no data the class name predicts, and the first sentence moved the counts too little. First diagnose the reasons of the judge at no model cost, then add 1 hook in `judge-class.md` with a pre-check.

## Requirements

Verify: Done when the hook lands with its wording test or is ruled out.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-12: audit correction C-22 (same report): done by story 2.19; the hook stands in `judge-class.md`, line 83 (Prediction Failure on a class whose only fields are functions); closed.
