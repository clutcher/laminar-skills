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

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because edge cases and keys drafted ahead of any run that needs them.
