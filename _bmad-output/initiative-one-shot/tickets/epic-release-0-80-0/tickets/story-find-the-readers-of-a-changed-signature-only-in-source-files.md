---
id: 20
type: story
title: "Find the readers of a changed signature only in source files that call it"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: medium
---

# Find the readers of a changed signature only in source files that call it

## Description

When a design model changes the signature of a method, such as push(branch) becoming push(branches) on a git class, `planMigration` of the design skill stops with `step-on-unlisted-file`. Its search for readers matches every file that holds the class word and the method word, prose documents included, such as an instruction file, a manual and planning Markdown files, none of which holds a call. The script then requires those documents as `modified` children, which would send a writer to edit them, and a `scriptCases` answer does not clear this defect, so the plan reaches `ready` only by a false modification or a bypass by hand. The code stands in `plugins/laminar/skills/design/scripts/check/DesignDefect.mjs` and `references/design-checks.md`. Proposed fix: limit the reader search to source files of the languages of the model, or to files that hold a call form on a receiver of that type, and let a `scriptCases` answer settle a `step-on-unlisted-file` case.

## Requirements

Verify: Done when a design-check fixture at $0 with a changed signature and prose files that name the class and the method plans no step on the prose files, and the fixture passes in the checklist.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
