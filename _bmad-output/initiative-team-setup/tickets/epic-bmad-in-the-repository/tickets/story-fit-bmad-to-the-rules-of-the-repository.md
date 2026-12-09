---
id: 2
type: story
title: "Fit BMad to the rules of the repository"
parent: epic-bmad-in-the-repository
after: []
refined: false
hitl: false
---

# Fit BMad to the rules of the repository

## Description

`AGENTS.md` already says a BMad skill that commits runs only in the main session, and the BMad project setup has run. Add `_bmad/custom/rules.toml` that points BMad agents at `AGENTS.md` and `.claude/rules/`, and create no `CLAUDE.md`, by D418.

## Requirements

Verify: Done when a BMad ticket session in a scratch clone reads the rules of the repository and commits nothing outside the main session.

## References

- parent — _bmad-output/initiative-team-setup/tickets/epic-bmad-in-the-repository/epic-bmad-in-the-repository.md
- source — docs/records/decisions.md, D367

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- 2026-12-09 status: in-progress. Left: the Verify line (a BMad ticket session in a scratch clone reads the rules and commits nothing outside the main session) has no run on record; rules.toml carries the repository facts, but the scratch-clone session is not done.
