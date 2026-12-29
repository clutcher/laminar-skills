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
- 2026-12-29: from the points found while the code review moved onto the new engine (point 17): cached I/O rules of 1 change are used whole for a later change, because the key of the cache holds the repository and its dependency files and not the end calls, so an end call that only the later change has stays unknown and nobody is asked; reproduced, and the review before the switch has the same rule. Proposed work: where the cached rules leave a group open, ask only the step `uncoveredGroups` for it and store the joined rules, for up to 1 screen call more.
