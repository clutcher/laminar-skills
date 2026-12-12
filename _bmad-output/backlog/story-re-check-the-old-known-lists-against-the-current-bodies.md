---
id: 22
type: story
title: "Re-check the old known lists against the current bodies"
after: []
refined: false
hitl: false
---

# Re-check the old known lists against the current bodies

## Description

Mostly done by the consistency passes (audit correction C-25 of 2026-12-12); what remains is the old known lists of the 0.78.0 release (the test-name entry and the ticket clause under Patterns, 6 clearing and 3 raising rules with no basis, weak expected lines on neutral paths) and the word 'case' of backlog 80. The first description: check the known list of the 0.78.0 release, the open rulings of the list of 2026-10-12 that need code, and the release-audit items of phase 2 against what the consistency passes have fixed since. 2 wording tests of the known list against the book wait for a go.

## Requirements

Verify: Done when each item is closed, ticketed apart, or dropped with a reason.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-39: old known lists: the test-name entry and the ticket clause stay under Patterns, 6 clearing and 3 raising rules have no basis, and expected lines on neutral paths are weak.
- 2026-12-12: audit correction C-25 (same report): this ticket is mostly done by the consistency passes; it is narrowed to the T3-39 items above and the T3-15 item of backlog 80.
