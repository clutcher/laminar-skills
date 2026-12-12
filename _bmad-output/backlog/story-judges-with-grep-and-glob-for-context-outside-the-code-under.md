---
id: 39
type: story
title: "Judges with Grep and Glob for context outside the code under review"
after: []
refined: false
hitl: false
---

# Judges with Grep and Glob for context outside the code under review

## Description

A judge with search tools, only for items that need context outside the code under review, such as a combination of 2 enum fields that only the checks of the repository show as forbidden. Touches the prevention judge and the workflows.

## Requirements

Verify: Done when a pilot saves a case.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-45: a To consider item may need a smarter refuter; this stays an idea under this ticket.
- 2026-12-12: ruling (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 33): a To consider item is a question the code cannot answer, so the refuter never checks it and the verifier drops one only with a fact from the code; a smarter-search refuter keeps that.
