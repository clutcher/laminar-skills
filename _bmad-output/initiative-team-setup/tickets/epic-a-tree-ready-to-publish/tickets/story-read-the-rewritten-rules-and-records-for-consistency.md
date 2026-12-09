---
id: 3
type: story
title: "Read the rewritten rules and records for consistency"
parent: epic-a-tree-ready-to-publish
after: []
refined: true
hitl: false
risk: medium
---

# Read the rewritten rules and records for consistency

## Description

The rules, the maintainer skills and the decisions record agree with each other before the tree is published.

## Requirements

- **REQ-01 — Read:** an Opus read shall compare `AGENTS.md`, the rules files, the maintainer skills and `docs/records/decisions.md` against each other.
- **REQ-02 — Report:** the read shall write each conflict it finds into a consistency report.
- **REQ-03 — Fix:** each conflict shall end fixed in the file that is wrong, or ruled with its reason.
- **REQ-04 — Clean:** WHEN the fixes land, the checklist shall report 0 defects.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The read over the 4 sources | A report that lists each conflict, such as a ruling that disagrees with a rules sentence | Read of the report |
| REQ-03 | The report after the fixes | 0 open conflicts | Read of the report |
| REQ-04 | The checklist after the fixes | 0 defects, no check `SKIPPED` | Checklist |

Verify: The consistency report holds 0 open conflicts.

## References

- parent — _bmad-output/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup, blocks ticket 2.5.
- 2026-12-09 status: ready-for-dev. Left: no consistency report with 0 open conflicts exists; the final review found a contradiction of AGENTS.md and decider.md with D420 and D421 (M4) and a lost project-description rule (H2); run check-consistency after those edits land.
- 2026-12-09 note: the read runs as part 4 of the skill `check-consistency`, the maintainer rules, before the push: 2 Opus readers, with the report at `.workspace/reports/<date>-consistency-maintainer-rules.md`.
- 2026-12-09 note: H2 is closed by D417, merged into D360, which drops the project-description rule on purpose; M4 is fixed in `AGENTS.md`, *Roles*, and in `.claude/rules/decider.md`, section 3.
- 2026-12-09 note: part 4 of check-consistency ran (reports .workspace/reports/consistency/2026-12-09/maintainer-rules-R1.md and -R2.md, 38 rows); every row is fixed or ruled.
