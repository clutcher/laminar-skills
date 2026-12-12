---
id: 64
type: story
title: "A design-check stop that a calling loop cannot tell from a crash"
after: []
refined: false
hitl: false
---

# A design-check stop that a calling loop cannot tell from a crash

## Description

`finishModel.mjs` writes the outcome file also on a stop, with the reason.

## Requirements

Verify: Reopens on a calling loop that must tell a stop from a crash by script.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because edge cases and keys drafted ahead of any run that needs them)
- 2026-12-12: audit correction C-16 (same report): option B landed in commit 1bf086b8 (feat(design): keep what a stopped finish step said in plans/<n>/finish-stop.json, `finishModel.mjs` and `FinishStop.mjs`); closed.
