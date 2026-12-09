---
id: 2
type: story
title: "Rule the scope of the words check over the newly published text"
parent: epic-a-tree-ready-to-publish
after: []
refined: true
hitl: false
risk: low
---

# Rule the scope of the words check over the newly published text

## Description

The scope of the `words` check over the newly published text is ruled from a measured defect count, so the checklist reads that text by a known rule.

## Requirements

- **REQ-01 — Count:** the `words` check shall run once over `AGENTS.md`, `.claude/` and `docs/records/`, at no model cost.
- **REQ-02 — Ruling:** the decider shall record a ruling on the scope of the check, with the defect count as its ground.
- **REQ-03 — Setting:** the shared maintainer settings shall hold the scope that the ruling sets.
- **REQ-04 — Clean:** WHEN the scope is set, the checklist shall report 0 defects.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | 1 run of the `words` check over the 3 paths | A defect count per path | Check run |
| REQ-02 | The decisions record | An entry rules the scope and cites the count | Read |
| REQ-03, REQ-04 | The checklist after the setting changes | 0 defects, no check `SKIPPED` | Checklist |

Verify: The ruling is recorded, the scope is set, and the checklist is clean, before the review of the whole tree.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D378

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup, blocks ticket 2.5.
- 2026-12-09 status: in-progress. Left: D378 records the scope but is still OPEN and fix-owed in the decisions record; whether the words check covers the instructions file, the rules, the skills and the records, and the BMad output, needs the ruling of the maintainer; then the checklist must be clean before the review of the tree.
- 2026-12-09 note: D378 is decided and rules the checks home-paths and hard-wrap only; the scope of the check `words` over the maintainer files has no ruling yet, and REQ-02 waits on it.
- 2026-12-09 Decision: D378 rules the scope of the check `words`: its plain-word and number-word advice stays on the shipped scope and does not run over the maintainer files for now, so the shared settings keep the scope they hold; `.claude/rules/prose.md`, section 1, states which files the check reads. REQ-01 is not run, because the ruling keeps the scope and needs no count.
