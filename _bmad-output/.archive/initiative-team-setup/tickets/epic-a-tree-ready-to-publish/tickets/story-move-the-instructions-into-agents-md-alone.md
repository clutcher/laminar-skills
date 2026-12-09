---
id: 13
type: story
title: "Move the instructions into AGENTS.md alone"
parent: epic-a-tree-ready-to-publish
after: [10]
refined: false
hitl: false
risk: high
---

# Move the instructions into AGENTS.md alone

## Description

Write the instructions of the repository in AGENTS.md with no CLAUDE.md, and refresh it with `bmad-project-context`. The setup checks that Claude Code is 2.1.277 or later. Every check, hook, gated path, rules `paths` entry and reference that names CLAUDE.md names AGENTS.md instead.

## Requirements

Verify: Done when `rg -uu CLAUDE.md` over the tracked text finds no instruction file name, no CLAUDE.md file exists, the setup reports a Claude Code older than 2.1.277, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D418
