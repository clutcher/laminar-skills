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

Part of the carry over rounds is built: the decisions of earlier shape runs and the answers of a committed group are carried. What is left: the unbuilt options of the carried decided list, and the merge of a stored run folder that keeps only its reports. Check whether 4 faults still stand, and fix those that do: a second writer stop is found only on equal text, recorded stops are not renamed, a plan whose writers stopped keeps the outcome ready, and a carried decision is not keyed again after a rename (this fourth fault landed in commit 34452997). Touches `plan/DecidedReview.mjs` and the scripts of the design rounds.

## Requirements

Verify: Reopens on a replay that shows 1 of them as a cause of repeats.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it changes how the writers run or report, or what round 2 carries; the goal is round 1)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-34: the consumer's entry-level test step (c) is not ported, and the decided list is not in every answer pass.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-4: the trigger rows of the old waiting list are lost: F3, the combined result by class, and the 2 senses of wiring.
- 2026-12-12: audit correction C-15 (same report): the re-key after a rename and A1 landed in commit 34452997; faults 5, 6, 7 and 9 and the alsoDecidedBy limit remain.
