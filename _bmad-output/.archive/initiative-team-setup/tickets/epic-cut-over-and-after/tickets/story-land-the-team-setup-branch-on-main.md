---
id: 1
type: story
title: "Land the team-setup branch on main"
parent: epic-cut-over-and-after
after: ['2.6', '2.4']
refined: false
hitl: false
---

# Land the team-setup branch on main

## Description

The branch already holds the tracked `.claude/`, `AGENTS.md`, records and `.gitignore` lines, and `pushRule` set to `pull-request`. Refresh the backup, cherry-pick every `main` commit made since the branch started, remove the transition keys of the P1 build, and bring the branch to `main`.

## Requirements

Verify: Done when `git ls-files` equals the reviewed set and the local design-text designer agent stays untracked.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-cut-over-and-after/epic-cut-over-and-after.md
- source — docs/records/decisions.md, D420, D371, D372, D377

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- 2026-12-08: The commits stand on local `main`, and the checklist and the publish checks are clean there; publishing by a pull request belongs to "Push the cut-over and record it by command".
- 2026-12-08: Next step: the maintainer sets the branch protection of `main` on GitHub.
- 2026-12-08: Next step: the main session pushes a feature branch made from local `main`, on the yes in the permission prompt, and opens the pull request.
- 2026-12-08: Next step: it lands by the admin bypass of the maintainer, or after the approving review of the code owner where another person opens it, with no merge commit and no squash.
- 2026-12-09 status: in-progress. Left: waits on the rebuilt commits, the push and the pull request; Verify (git ls-files equals the reviewed set, the design-text designer agent untracked) is checked at the landing.
- 2026-12-09: The 9 commits are ready, and both publish checks pass.
- 2026-12-09: the branch team-setup is pushed with 11 commits, and pull request 6 is open into main; the maintainer lands it by the admin bypass as a rebase merge.
- 2026-12-09: done. Pull request 6 landed on main by a rebase merge at 558dde5b.
