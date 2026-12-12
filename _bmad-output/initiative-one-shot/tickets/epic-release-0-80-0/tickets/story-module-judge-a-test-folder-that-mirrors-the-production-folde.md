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
- Outcome, 2026-12-12: a test folder whose only change is a created subfolder is read over the files of that subfolder, so a mirrored subfolder clears its parent and a loose builder or an unmatched test name keeps the parent with the module judge. It is a script fix in `TestLayout.readTheFacts`, with no body change, so the gate is script tests, $0 re-extracts and 2 new cases, not a wording A/B.
- Evidence of the Verify line: 3 script tests in `test-folder-modules.test.mjs`; a $0 re-extract and re-prepare of the review of compare-10 drops only the module item of the test folder `importfile`; the same on the 242 cases of the release suite of 0.79.0 changes 3 module items (the parent `src` of a wholly created `src/test`, in 3 cases whose graded finding stands on a deeper folder). Cases `test-folder-gains-a-mirrored-subfolder` and `test-folder-gains-a-subfolder-with-loose-support` are written and not run.
