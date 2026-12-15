---
id: 30
type: story
title: "Design: order the removal of a folder after every group that still uses it"
parent: epic-release-0-80-0
after: [22]
refined: true
hitl: false
risk: medium
---

# Design: order the removal of a folder after every group that still uses it

## Description

The design planner puts the removal of a folder in the last group (`MigrationSteps.mjs`, where each removed folder goes to the last group with the folder path as its only file), and the group order (`MigrationGroups.mjs`, `isTouching`) compares only file paths, so the last group never waits for a group that still uses the files of the folder.

## Requirements

- **REQ-01 — Wait:** the group that removes a folder shall wait for every group that changes a file that reads a file of that folder.
- **REQ-02 — Test:** a script test shall hold a removed folder that an earlier and a later group use, and a folder no group uses.
- **REQ-03 — Same output:** a plan with no removed folder, or a removed folder no group uses, shall stay unchanged.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: the group of the removal step, and the plan of a run with no tree.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A removed folder whose file is read by a class of group 1 and a class of group 3, with the removal in group 4 | The group of the removal depends on groups 1 and 3 | Script test |
| REQ-02, REQ-03 | A removed folder no file reads | The group of the removal depends on no group | Script test |
| REQ-03 | The planner on every stored design model, old and new code | Only plans with a removed folder differ | Same-output gate |

Verify: A script test holds a removed folder that an earlier group and a later group use, and the group of the removal waits for both; the same-output gate holds on the stored design runs, so a plan with no removed folder is unchanged; and the checklist is clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-15 outcome: done. The step that removes a folder lists, after the folder path, each file that a changed class of the model holds and that refers to a removed file of the folder, found in the tree; so the existing file-overlap rule makes its group wait for every group that edits such a file. The group of the removal stays the last group; with no tree the step lists only the folder, as before.
- Gate on 200 stored design models (copies in a scratch folder): with no tree all 200 plans are byte-identical; with the tree of the plan commit, 25 plans with a removed folder were planned, 13 of them hold a removal step with more files, and the waits of 1 plan change (the db-scheduler first-design results model, group 3 now waits for groups 1 and 2, before only 2). The other 12 already waited for the groups that use the folder through other steps.
- Words: `references/design-checks.md`, the section of the folder check (the line that says a removed child gets its step "in the migration stage removals of the last group") still holds, because the group does not change.
