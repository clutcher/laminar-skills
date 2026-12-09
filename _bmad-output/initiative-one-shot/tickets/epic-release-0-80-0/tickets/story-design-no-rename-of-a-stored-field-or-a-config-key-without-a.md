---
id: 12
type: story
title: "Design: no rename of a stored field or a config key without a compatibility step"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Design: no rename of a stored field or a config key without a compatibility step

## Description

A design may rename a stored field or a config key only with a compatibility step for the data and the files that already exist. Rank 3 of D407.

## Requirements

- **REQ-01 — Compatibility step:** WHEN a design renames a stored field or a config key, the design shall carry a compatibility step for the existing data and files.
- **REQ-02 — No silent rename:** A design shall not rename a stored field or a config key as a plain edit.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A case whose change renames a stored field and a config key | The design holds a compatibility step for each | Design-case run |
| REQ-01 | The designing text with the new sentence, against its controls | The sentence changes the result as stated | Wording A/B |

Verify: A design-case run on a case with such a rename names its compatibility step, and the wording A/B passes.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
