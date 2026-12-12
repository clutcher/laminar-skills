---
id: 28
type: story
title: "Batched judge calls and the concurrency arm"
after: []
refined: false
hitl: false
---

# Batched judge calls and the concurrency arm

## Description

A judge call that judges several abstractions of 1 scale with the id stamped per abstraction, needed above about 900 abstractions per run, and a measure of 32 and 64 concurrent agent calls in `review-judge.js`.

## Requirements

Verify: Reopens on the first review of 100 or more files.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because cost, stored-run and report form; none changes what is kept after round 1)
