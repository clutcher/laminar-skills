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

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-cut-over-and-after/epic-cut-over-and-after.md
- source — docs/records/decisions.md, D371

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): keep, because team setup; blocked by ticket 3.2.
- 2026-12-09 status: draft, blocked. Left: everything; waits on ticket 3.2.
- 2026-12-09 note: by D371, this ticket does not wait on the end of the one-shot work, because the team-setup initiative closes first and the 0.80.0 release tickets wait on that close (D407).
- 2026-12-09 note: the same commit removes the entry `.workspace/maintainer.json` from `scopes.bannedStringsDefinedIn` of `.claude/maintainer-settings.json`, by D371.
- 2026-12-09 note: done. Removed `.workspace/tools/` (the frozen old maintainer tooling, 8.3 MB) and `.workspace/maintainer.json` (21.6 KB) by their literal paths, after a backup refresh to the local backups folder `old-maintainer-tooling-2026-12-09` that matches the originals under `diff -r`. The entry `.workspace/maintainer.json` left `scopes.bannedStringsDefinedIn`, the transitional comment left the banned-strings check, and 4 test fixtures no longer name the removed paths. The block D409 on 2.10 to 2.21 of epic-release-0-80-0 is cleared.
- 2026-12-09 ruling (D371): the maintainer dropped the wait of 1 week on main before the delete and closes the initiative on the day the cut-over lands, so the old tooling is deleted once the cut-over lands, after a backup.
- 2026-12-09: the tracked change of this ticket lands with the closing pull request of the initiative, and the checklist of that branch is quoted in the pull request.
