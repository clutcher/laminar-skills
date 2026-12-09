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

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
