---
id: 17
type: story
title: "Churn script: pair a method with its caller correctly"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Churn script: pair a method with its caller correctly

## Description

The churn script of the consistency check pairs a method with its caller, so a method and its caller show up as 1 flagged member in opposite directions. In the last run, 12 of 13 rows were this noise. This is a maintainer tool and ships no file. Rank 8 of D407.

## Requirements

- **REQ-01 — Pairing:** The churn script shall not pair a method with its caller as 1 member flagged in opposite directions.
- **REQ-02 — Test:** A script test shall hold the pairing of a method with its caller.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The stored runs, before and after | The rows from the pairing of a method with its caller are gone, and the real changes stay | Rerun at no model cost on the stored runs |
| REQ-02 | A method and its caller in a test fixture | No row | Script test |

Verify: A rerun on the stored runs shows no row from the pairing of a method with its caller, and a script test holds it.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- Outcome, 2026-12-12: the pairing of the members of 2 shape models takes a member of the same name first, and a method added with the name another member carries as its identity gets an identity of its own, so a caller and the part extracted from it are 2 members.
- Evidence of the Verify line: 2 script tests in `churn-in-stored-runs.test.mjs`; the rerun on the stored compare-10 gives 0 rows where it gave 13, and compare-7, 8 and 9 keep their 20, 14 and 8 rows unchanged. Row 1, which the plan expected to stay, goes too: it is the same pairing, because the old name returns on a new method and not on the renamed one.
