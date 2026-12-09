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

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because it widens what the review sees, which raises the bar of the one-shot work instead of serving it.
