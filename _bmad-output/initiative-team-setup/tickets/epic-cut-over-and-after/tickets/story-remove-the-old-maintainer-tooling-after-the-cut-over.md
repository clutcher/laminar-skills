---
id: 3
type: story
title: "Remove the old maintainer tooling after the cut-over"
parent: epic-cut-over-and-after
after: [2]
refined: false
hitl: true
---

# Remove the old maintainer tooling after the cut-over

## Description

Delete the frozen old maintainer tooling and its old config file by literal paths, after a backup refresh. The frozen folder exists only in the tree of the maintainer, so the maintainer does this work.

## Requirements

Verify: Done when no check, hook or record names a removed path, and the checks of the new setup pass, and the D407 block on 2.10 to 2.18 of epic-release-0-80-0 is cleared, so they become ready by BMad's normal flow.

## References

- parent — _bmad-output/initiative-team-setup/tickets/epic-cut-over-and-after/epic-cut-over-and-after.md
- source — docs/records/decisions.md, D371

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): keep, because team setup; blocked by ticket 3.2 and 1 week on main.
- 2026-12-09 status: draft, blocked. Left: everything; waits on 1 week of the new setup on main.
- 2026-12-09 note: by D371, this ticket does not wait on the end of the one-shot work, because the team-setup initiative closes first and the 0.80.0 release tickets wait on that close (D407).
- 2026-12-09 note: the same commit removes the entry `.workspace/maintainer.json` from `scopes.bannedStringsDefinedIn` of `.claude/maintainer-settings.json`, by D371.
