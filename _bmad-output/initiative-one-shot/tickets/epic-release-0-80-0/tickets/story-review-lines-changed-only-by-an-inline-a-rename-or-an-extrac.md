---
id: 13
type: story
title: "Review: lines changed only by an inline, a rename or an extract stay outside the change"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Review: lines changed only by an inline, a rename or an extract stay outside the change

## Description

A line that the change only inlines, renames or extracts is read as outside the change, as a call that only moved already is. Touches the wording of the refuter and the verifier. Rank 4 of D407.

## Requirements

- **REQ-01 — Outside the change:** WHEN a line is changed only by an inline, a rename or an extract, the refuter and verifier shall read it as outside the change.
- **REQ-02 — Held findings:** A line changed in meaning shall stay inside the change.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Stored findings on lines changed only by an inline, a rename or an extract | They are refuted as outside the change | Wording A/B of the refuter and the verifier |
| REQ-02 | The control findings on lines changed in meaning | They are kept | Wording A/B controls |

Verify: The wording A/B of the refuter and the verifier passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
