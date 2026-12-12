---
id: 27
type: story
title: "Unknown I/O end methods"
after: []
refined: false
hitl: false
---

# Unknown I/O end methods

## Description

The I/O paths judge gets only the end methods that the screener marks io, and those left unknown are written apart and not judged. The options are a screen per end method, better type inference of locals, or a full answer to the bare groups in the rule call.

## Requirements

Verify: Done when every unknown end method is dealt with.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it)
