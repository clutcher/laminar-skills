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

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because cost, stored-run and report form; none changes what is kept after round 1)
