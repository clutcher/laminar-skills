---
id: 4
type: story
title: "Intermediate variables that repeat the call they hold"
after: []
refined: false
hitl: false
---

# Intermediate variables that repeat the call they hold

## Description

A convention of the variable judge with its exceptions: a narrowing of a type that allows absence, a value read twice, and a call that costs. It is never a finding of its own.

## Requirements

Verify: Done when its own eval case exists before any text in `judge-variable.md`.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
