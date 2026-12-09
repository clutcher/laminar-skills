---
id: 5
type: story
title: "Test a fresh clone as a teammate"
parent: epic-a-tree-ready-to-publish
after: ['1.2', 2, 3, '1.3', 1]
refined: false
hitl: false
---

# Test a fresh clone as a teammate

## Description

Clone the branch under a fresh Claude config with no user hooks, no local settings, no book and no eval data, and run `/set-up-clone` with no project folder.

## Requirements

Verify: Done when the hooks resolve and fail closed before the setup, the checklist after the setup passes with only named skips, and a push to `main` is denied.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D373

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- 2026-12-08: Done: 2 fresh clones were tested, and the blockers found are fixed: BMad's files are tracked as BMad lays them out, the book checks SKIP with no book, the glossary slice is tracked, and a flat book root is read.
- 2026-12-09 status: in-progress (was done). Left: the test passed before the rename of the skills and the move of the instructions into AGENTS.md; it reruns on the final tree after the commits are rebuilt.
- 2026-12-09: Done: the rerun on the final tree (main at b069cf4b) passed. The hooks resolve and fail closed before the setup. setup.mjs reports ready. The checklist in the clone passes with only the book checks skipped, and writes the stamp. A push to main is denied. Steps 1, 2, 3 and 5 of set-up-clone need a person.
