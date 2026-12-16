---
id: 76
type: story
title: "A writer answer for a finding a fact shows false"
after: []
refined: false
hitl: false
---

# A writer answer for a finding a fact shows false

## Description

`rule-says-otherwise` needs a named rule, so such a finding falls to changes-the-model; the evidence must be the fact that the check of the finding names. Touches `design-writer.md` and the evidence script.

## Requirements

Verify: Done when the maintainer rules the guard and a writer A/B passes.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because no ruling is in sight, and no compare run has shown it as a cause)
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 1 item of the reference-case run to this ticket (L6; a self-check answered rule-says-otherwise on a general naming rule after a rename, and the review judges otherwise).
