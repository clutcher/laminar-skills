---
id: 10
type: story
title: "Rename the maintainer skills by their name field"
parent: epic-a-tree-ready-to-publish
after: [9]
refined: false
hitl: false
risk: low
---

# Rename the maintainer skills by their name field

## Description

Rename the maintainer skills in full, by the amended ruling D411: the folder, the `name:` field and every reference in the tracked tree, records and tickets included. The names are verb first and with no prefix: checklist is run-checklist, publish-check is check-before-push, release is move-the-version, setup is set-up-clone, eval-run is run-eval, wording-test is test-agent-wording, audit is audit-agent-bodies, consistency is check-consistency, and guards is hook-scripts. The hook commands of `.claude/settings.json` change in the same commit, and so does the timeout of the hook `bashCommandGuard`, from 5 to 120 seconds.

## Requirements

Verify: Done when `rg -uu 'laminar-(checklist|publish-check|release|setup|eval-run|wording-test|audit|consistency|guards)'` over the tracked tree finds no old name, no old folder exists, every hook command of `.claude/settings.json` resolves, the timeout of `bashCommandGuard` is 120 seconds, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D411

## Notes

- The new story that moves the instructions into AGENTS.md comes after this ticket.
- The ticket waits for the slimmed CLAUDE.md, so that the names change in 1 pass over the new text.
