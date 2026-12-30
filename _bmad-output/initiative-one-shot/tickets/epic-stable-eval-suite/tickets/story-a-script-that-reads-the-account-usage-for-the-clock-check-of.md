---
id: 6
type: story
title: "A script that reads the account usage for the clock check of the usage budget"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
---

# A script that reads the account usage for the clock check of the usage budget

## Description

The clock check of the usage budget needs the measured usage of the account. A script in a maintainer skill reads it, so the check compares a measured number.

## Requirements

Verify: Done when the script runs from its maintainer skill and the clock check reads its output.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md

## Notes

- Triage hint (not a decision): none; this ticket came after the keep-or-drop pass of the Analyst.
- 2026-12-30: left open. Missing: a script that reads the usage of the account. `run-usage.mjs` reads the usage of a run.
- 2026-12-30 — Dropped, by D526 (a): no usage budget is tracked, so no script needs the usage.
