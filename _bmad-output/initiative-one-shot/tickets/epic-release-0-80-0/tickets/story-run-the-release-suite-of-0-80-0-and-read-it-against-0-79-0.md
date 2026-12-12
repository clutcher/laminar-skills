---
id: 8
type: story
title: "Run the release suite of 0.80.0 and read it against 0.79.0"
parent: epic-release-0-80-0
after: [9]
refined: false
hitl: false
---

# Run the release suite of 0.80.0 and read it against 0.79.0

## Description

The review suite on a frozen copy, compared case by case with the 0.79.0 suite, with every newly failing line attributed. Watch the bike-rental line whose S2 the checking stage lost by variance of the claim text.

## Requirements

Verify: Done when every newly failing line is attributed and accepted or fixed.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-12: ruling: the suite runs on the deployed 0.80.0 after the release pull request reaches main, as the test run of the deploy, read case by case against eval-r790 with suite-compare.mjs; a newly failing line attributed to a change of the release is fixed in 0.80.1. The order follows story 9.
- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, release gate.
