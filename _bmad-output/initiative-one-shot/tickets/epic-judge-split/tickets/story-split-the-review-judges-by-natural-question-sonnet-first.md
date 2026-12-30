---
id: 1
type: story
title: "Split the review judges by natural question, Sonnet first"
parent: epic-judge-split
after: []
refined: false
hitl: false
---

# Split the review judges by natural question, Sonnet first

## Description

Each judge moves to 1 question per call on Sonnet, and a check moves to Haiku only after it matches Sonnet on items it was not tuned on. The joined chain body, the step-4 exit fix and the router that keeps the chain check open on every S5 item carry over, and the method-judge pieces left out of the last consistency pass come back inside the split.

## Requirements

Verify: Done when a run of the evals on a fresh held-out set meets the maintainer's bars against today's whole bodies.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-judge-split/epic-judge-split.md
- source — docs/records/decisions.md, D335, D341

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because judge wording that waits on a ruling, with no one-shot fault behind it)
- Decision: 2026-12-09 — the code judges later migrate onto the generic judges of the initiative review any abstraction, where a generic judge matches the code judge on its eval cases (D474).
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-36: the open points of D335 are: a full redo or step by step, and what the gate reads for a new body with no old body.
- 2026-12-12: audit correction C-5 (same report): the drop hint went against D400 and D335 ("Basically we must go with splitting."); it is void.
- 2026-12-30: left open. Missing: a run on a fresh held-out set that meets the bars. The rulings on the bars, the order and the gate are open, and so is the question of the initiative code review on the new engine, which of the 2 split plans stays.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.1, by D526 (a).
