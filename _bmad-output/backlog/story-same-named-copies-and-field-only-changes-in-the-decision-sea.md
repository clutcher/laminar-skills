---
id: 33
type: story
title: "Same-named copies and field-only changes in the decision search"
after: []
refined: false
hitl: false
---

# Same-named copies and field-only changes in the decision search

## Description

The decision search drops same-named declarations in other files, and a class changed only in fields or cases gets no class-level search; both were measured and set aside as noise. The self-match of dependency types in the stem search is the first fix if reopened.

## Requirements

Verify: Reopens on a measured miss that a reader of the copy would have needed.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because cost, stored-run and report form; none changes what is kept after round 1.
