---
id: 16
type: story
title: "Module judge: a test folder that mirrors the production folder is the expected place"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Module judge: a test folder that mirrors the production folder is the expected place

## Description

The module judge reads a test folder that mirrors the production folder as the expected place of the tests, and flags no split for it. Rank 7 of D407.

## Requirements

- **REQ-01 — Expected place:** WHEN a test folder mirrors the production folder, the module judge shall read it as the expected place of the tests.
- **REQ-02 — No split finding:** The module judge shall raise no split finding for a mirrored test folder.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A module with a test folder that mirrors the production folder, against its controls | No finding on the test folder | Wording A/B of the module judge |
| REQ-01 | A test folder that does not mirror the production folder | The finding stays | Wording A/B controls |

Verify: The wording A/B of the module judge passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
