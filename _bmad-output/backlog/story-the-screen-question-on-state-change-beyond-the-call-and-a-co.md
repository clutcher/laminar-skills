---
id: 19
type: story
title: "The screen question on state change beyond the call and a constructor"
after: []
refined: false
hitl: false
---

# The screen question on state change beyond the call and a constructor

## Description

Every constructor variant turned records and data classes true on the screen question `changesStateBeyondTheCall`. The fix is wording about the method body only in `screen-presence.md`, or a script rule that never closes the check on a constructor that assigns fields.

## Requirements

Verify: Done when the wording test or the script test passes.

## References

- source — docs/records/decisions.md, D351

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-45: the screen question here is part of the new backlog story on the review of documentation alone and on reporting time and files.
