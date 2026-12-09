---
id: 61
type: story
title: "Decision carry over rounds: the unbuilt parts"
after: []
refined: false
hitl: false
---

# Decision carry over rounds: the unbuilt parts

## Description

Part of the carry over rounds is built: the decisions of earlier shape runs and the answers of a committed group are carried. What is left: the unbuilt options of the carried decided list, and the merge of a stored run folder that keeps only its reports. Check whether 4 faults still stand, and fix those that do: a second writer stop is found only on equal text, recorded stops are not renamed, a plan whose writers stopped keeps the outcome ready, and a carried decision is not keyed again after a rename. Touches `plan/DecidedReview.mjs` and the scripts of the design rounds.

## Requirements

Verify: Reopens on a replay that shows 1 of them as a cause of repeats.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because it changes how the writers run or report, or what round 2 carries; the goal is round 1.
