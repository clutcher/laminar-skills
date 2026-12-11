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

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because judge wording that waits on a ruling, with no one-shot fault behind it.
- Decision: 2026-12-09 — the code judges later migrate onto the generic judges of the initiative review any abstraction, where a generic judge matches the code judge on its eval cases (D429).
