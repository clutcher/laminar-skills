---
id: 15
type: story
title: "Code-style: a convention fix that moves a name checks the name in its new place"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Code-style: a convention fix that moves a name checks the name in its new place

## Description

A fix of a convention finding that moves a name checks the name again in its new place, so the new place does not break a naming rule. Rank 6 of D407.

## Requirements

- **REQ-01 — Name recheck:** WHEN a fix of a convention finding moves a name, the code-style text shall have the name checked again in its new place.
- **REQ-02 — Same rules:** The code-style text shall apply the same naming rules to the new place as to the old one.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A convention fix that moves a name into a place with another naming rule, against its controls | The writer checks the name in the new place | Wording A/B of the code-style text |

Verify: The wording A/B of the code-style text passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
