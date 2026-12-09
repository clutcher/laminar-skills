---
id: 55
type: story
title: "Design-check edge cases of the body reader"
after: []
refined: false
hitl: false
---

# Design-check edge cases of the body reader

## Description

A bare nested name used from another file, a call inside a template interpolation, a member call on a class with a supertype outside the model, and record deconstruction patterns are not checked.

## Requirements

Verify: Reopens on a model where 1 of them hides a true defect.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because edge cases and keys drafted ahead of any run that needs them.
