---
id: 9
type: story
title: "Slim CLAUDE.md and the 2 always-loaded rules files, fix their 4 errors, and make the push hook run the publish check"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
risk: high
---

# Slim CLAUDE.md and the 2 always-loaded rules files, fix their 4 errors, and make the push hook run the publish check

## Description

Cut the text that every session loads (about 10,500 tokens in CLAUDE.md and the 2 always-loaded rules files) to what every session needs and no hook enforces. Move the rest into path-scoped rules files, the skills or hooks, and drop what a hook states already or what repeats another file. Fix the 4 errors of the review: CLAUDE.md lets a session split or rewrite its unpushed commits where the global rule asks for the approval of the person; `session-work.md` lists the reading forms of a subagent without the list form of `tag`; CLAUDE.md names the git log of the manifests for the version where the hook says the history record; CLAUDE.md tells Claude to load a skill that only a person can start. Fix the contradiction of D410 and CLAUDE.md, *Projects*, on the measurement set: D410 keeps it outside the repository, and CLAUDE.md puts it in the project folder. Change the push hook so that it runs the publish check itself.

## Requirements

Verify: Done when the 3 files hold no claim that no hook or check carries out and no rule that stands twice, the 4 errors and the D410 contradiction are gone, a push of a feature branch runs the publish check and is refused on a defect, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D418, D410
- source — .workspace/reports/2026-12-09-claude-md-review.md (local report; its verified enforcement map and its verdicts are the ground)

## Notes

- A high-risk ticket: a rule moved out of the always-loaded files must still load where it is needed, so check beyond the criteria that each moved rule sits in a rules file whose paths load it, or in a skill whose description names its trigger.
- Dead key found by the review: `subagents.delegateEveryEdit` in the maintainer settings is read by no script; drop it or enforce it.
