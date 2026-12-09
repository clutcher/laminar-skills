---
id: 25
type: story
title: "Module judge on unchanged children of a modified folder in shape mode"
after: []
refined: false
hitl: false
---

# Module judge on unchanged children of a modified folder in shape mode

## Description

In shape mode the module judge raises on files the shape did not touch, and the verifier rejects each at the cost of 2 calls. The prepare side makes such a finding a consideration.

## Requirements

Verify: Done when the same-output gate and an eval run confirm it.

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because cost, stored-run and report form; none changes what is kept after round 1.
