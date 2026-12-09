---
id: 8
type: story
title: "A judge for the application scale"
after: []
refined: false
hitl: false
---

# A judge for the application scale

## Description

No judge is asked Prediction Failure or Unnamed Part Failure on an application, such as a new deployable that does not belong. Touches `checks/JudgeType.mjs` and a judge body.

## Requirements

Verify: Done when a design is ruled and the dropped lines of `new-package-that-does-not-belong` come back.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
