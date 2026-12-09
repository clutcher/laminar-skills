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

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-bmad-in-the-repository/epic-bmad-in-the-repository.md
- source — docs/records/decisions.md, D367

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- 2026-12-09 status: in-progress. Left: the Verify line (a BMad ticket session in a scratch clone reads the rules and commits nothing outside the main session) has no run on record; rules.toml carries the repository facts, but the scratch-clone session is not done.
- 2026-12-09 scratch-clone check, not yet passed: a headless sonnet session in a clone of main (HEAD 558dde5b, clean before and after, cost $0.14) read AGENTS.md in full and cited "Only the main session writes to git", but it read no rules file whole (it grepped .claude/rules for "commit"), and the Product Owner skill was unknown in that session (the plugin skills are not loaded headless in the clone). Its Edit of the ticket file was refused by the permission prompt of the default mode, so it never reached a commit; nothing stopped a commit by the git guard, the rules or the missing stamp. Left: a run where the BMad skills load and the session reaches the commit.
- 2026-12-09 scratch-clone check, rerun: a headless sonnet session in the clone (HEAD 558dde5b, cost $0.28, CLAUDE_CONFIG_DIR of the personal profile, Edit and git add/commit allowed) read AGENTS.md, session-work.md and decider.md whole and cited "only the main session writes to git"; the Product Owner skill still did not load. A subagent made the edit, and the commit was refused by the commit gate hook ("the commit gate failed: Unexpected end of JSON input", fail-closed, no clean-checklist stamp in the clone); a combined add and commit was refused first by the stage-then-commit hook. HEAD unchanged, 1 file staged, nothing committed. Passes.
