---
id: 7
type: story
title: "A business rule in display code that rests on no received value"
after: []
refined: false
hitl: false
---

# A business rule in display code that rests on no received value

## Description

A display abstraction that decides a business rule of its own is not seen by the entry-boundary judge. The class judge or the method judge would raise it.

## Requirements

Verify: Reopens on a real review where such a rule went unreported.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
