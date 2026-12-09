---
id: 11
type: story
title: "Turn the publish-readiness, glossary and records reviews into skill procedures"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
risk: low
---

# Turn the publish-readiness, glossary and records reviews into skill procedures

## Description

Write each review that the maintainer asks for repeatedly as a procedure of a skill: the publish-readiness review of the tree and the glossary review in the publish-check skill, and the records review in the decisions tool of the checklist skill. Each procedure lists its $0 script steps and its model-read steps, with the briefs of the readers and the criteria of a ready line, from the repeatable procedures of the 2 publish reviews, the glossary review and the 3 decisions reviews. Add the script steps that the reviews found missing, such as a `--locate` option of the excluded-content check that prints the place of a match, and a test that every 7-column row of the vocabulary stands under its Words table.

## Requirements

Verify: Done when each of the 3 reviews runs from its skill with no brief typed by hand, its script steps run at $0 on the tree, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D415
- source — .workspace/reports/2026-12-09-publish-review-claude.md, 2026-12-09-publish-review-bmad.md, 2026-12-09-glossary-slice-review.md, 2026-12-09-decisions-review-1.md (local reports; the section Repeatable procedure of each is the ground)

## Notes

- 2026-12-09 status: in-progress. Left: all of it; no review runs from its skill yet, and the script steps at $0 and a clean checklist come after.
- 2026-12-09 status: done. The 3 reviews run from skills: the publish-readiness review from `.claude/skills/check-before-push/references/publish-readiness-review.md`, with the glossary review as its agent D, and the records review from `.claude/skills/run-checklist/references/records-review.md`. The script steps are `list-review-scope.mjs`, `list_id_references.py` and the `--locate` option of the excluded-content check, and `vocabularyConsistency.test.mjs` tests that a row of the words that stands in the table of the pairs is a defect.
