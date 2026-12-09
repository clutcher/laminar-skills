---
id: 12
type: story
title: "Fix the public-fitness findings of the 2 publish reviews before the first push"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
risk: high
---

# Fix the public-fitness findings of the 2 publish reviews before the first push

## Description

Fold each fix into the unpushed commit it belongs to. (1) README.md: replace the sentence that says the checkers are kept privately, add a section on working on the plugin, and give the licence of every tracked part, with the BMad scripts under their own MIT licence. (2) The SARIF 2.1.0 schema under the fake-run folder gets a notice of its source and licence, or leaves the tree. (3) The 17 rows of `vocabulary.md` that stand after the Pairs table move into the Words table, with a test. (4) `maintainer-settings.json` holds 1 person's `projectsRoot` and the names of private tools and a private folder in `forbiddenReferences`; shared values become neutral and the rest moves to the local settings. (5) Stale READMEs and script headers: the fake-run README, the one-shot scripts that cite a private log, `compare-runs.py` and the old phases in `per-agent.py`, the comment in `MaintainerSettings.mjs`, and the run-together and stale sentences of `consumer-contract.md`. (6) The excluded-content check exits 1 on the 6 prevention decision names that the book prints, a false positive: let it subtract the shipped plugin text. (7) Wording: ticket 3.1 lists a memory folder and a copy of book notes, ticket 3.2 and `_bmad/custom/rules.toml` state the push rule that AGENTS.md does not hold, and a few lines of the records and the tickets point at a person or a project. (8) The reference-project items: tickets of the one-shot initiative that hold run sizes or the ordinal of a run, the epic of rules for the project's own repository, and the name of the project's own tooling.

## Requirements

Verify: Done when `check-range.mjs --from origin/main --to main` and `excluded-content-check.mjs . origin/main..main` both exit 0, a second read of the diff finds none of the findings, and the checklist is clean.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D416
- source — .workspace/reports/2026-12-09-publish-review-claude.md (local report; sections 2 to 4)
- source — .workspace/reports/2026-12-09-publish-review-bmad.md (local report; its must-fix and should-fix lists)

## Notes

- The items of the reports on run sizes and dates of the reference project in tickets and on test fixtures that describe the excluded files wait on the maintainer, so the ticket does not rewrite them until the maintainer rules.
- A high-risk ticket: a pushed line cannot be taken back, so check beyond the criteria with a second independent read of the whole diff for client identification by description.
