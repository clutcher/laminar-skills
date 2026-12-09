---
id: 105
type: story
title: "Hold a release of an agent-wording change until its suite passes"
parent: backlog
after: []
hitl: false
risk: medium
---

# Hold a release of an agent-wording change until its suite passes

## Description

A change of an agent body or of the body of the design writer lands on main before its release suite or its writer A/B can run, because the deploy of the skill move-the-version needs main. Design a hold so that such a change is not released until its suite passes, and so that a failed suite leads to a revert commit on main.

## Requirements

Verify: Done when the hold is designed, ruled in the decisions record, and stated in the skills test-agent-wording and move-the-version.

## References

- parent — _bmad-output/backlog/backlog.md
- source — the consistency read of the maintainer rules of 2026-12-09, rows R1 M5, R1 M10 and R1 M15
- context — .claude/skills/test-agent-wording/SKILL.md
- context — .claude/skills/test-agent-wording/references/writer-ab.md
- context — .claude/skills/move-the-version/SKILL.md

## Notes

- 2026-12-09: filed by a ruling of the maintainer; status draft.
