---
id: 13
type: story
title: "A listener under an out or spi folder"
after: []
refined: false
hitl: false
---

# A listener under an out or spi folder

## Description

A listener under such a folder is allowed but suspicious, because a listener is usually an entry. It is an item to consider from the module judge or the entry-boundary judge, never a finding.

## Requirements

Verify: Reopens on a run that places a listener under such a folder.

## References

- source — docs/records/decisions.md, D294

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
