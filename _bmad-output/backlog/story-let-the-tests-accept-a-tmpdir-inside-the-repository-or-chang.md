---
id: 104
type: story
title: "Let the tests accept a TMPDIR inside the repository, or change the rule"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Let the tests accept a TMPDIR inside the repository, or change the rule

## Description

The rule of `.claude/rules/session-work.md`, section 2, sets TMPDIR to `.workspace/tmp/<subagent name>/`, but the round-trip and fixture tests refuse a temporary folder inside a git working tree, and 294 tests failed falsely in 1 run; the fix agent used a folder outside the tree. Either make the tests accept a TMPDIR inside the repository, or change the rule to name a folder outside the tree.

## Requirements

Verify: Done when the tests pass with TMPDIR set to a folder under `.workspace/tmp/`, or the rule names a folder outside the tree and no brief contradicts it.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .claude/rules/session-work.md, section 2
