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

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
