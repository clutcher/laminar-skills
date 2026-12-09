---
id: 30
type: story
title: "REST callers the route search cannot see"
after: []
refined: false
hitl: false
---

# REST callers the route search cannot see

## Description

A path built from a constant declared elsewhere, and a route with fewer than 2 static segments, find no caller in `EntryBoundaryCallers`.

## Requirements

Verify: Done when both gaps are closed with no rise of false callers on the eval cases.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it.
