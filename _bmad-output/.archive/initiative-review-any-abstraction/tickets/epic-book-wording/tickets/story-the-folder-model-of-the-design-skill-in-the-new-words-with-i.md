---
id: 7
type: story
title: "The folder model of the design skill in the new words, with its release note"
parent: epic-book-wording
covers: [E11-REQ-09, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [6]
refined: true
hitl: false
risk: high
---

# The folder model of the design skill in the new words, with its release note

## Description

A folder is an abstraction, so the folder model of the shape model and the design model names its members inner abstractions. The key change is public and ships in the next version move after 0.80.2.

**Files:** `plugins/laminar/skills/design/` (`scripts/`, `SKILL.md`, `references/design-model.md`, `design-checks.md`, `design-rounds.md`, `designing.md`); `plugins/laminar/skills/review/` (`shape-model.md`, `scripts/code/inputs/shape/`, `scripts/code/inputs/repository/FileTree.mjs`, `scripts/review/prepare/abstractions/shape/`, `slices/FolderChildren.mjs`); `plugins/laminar/evals/design/` fixtures and `README.md`, `plugins/laminar/evals/grade-design.mjs`; `.claude/skills/move-the-version/data/consumer-contract.md`; the tests; the vocabulary rows child under removed folder, child file not in tree, group on modelled child and parent folder.

| Before | After |
| --- | --- |
| `folders[].children[]` in the shape model and the design model | `folders[].innerAbstractions[]` |
| `child-under-removed-folder`, `child-file-not-in-tree`, `group-on-modelled-child` | `inner-abstraction-under-removed-folder`, `inner-abstraction-file-not-in-tree`, `group-on-modelled-inner-abstraction` |
| `getFileOfTheChild`, `childOfFileMap` and every identifier with Child | `getFileOfTheInnerAbstraction`, `innerAbstractionOfFileMap`, InnerAbstraction |
| `ShapeFolderChildren.mjs`, `FolderChildren.mjs` | `ShapeFolderInnerAbstractions.mjs`, `FolderInnerAbstractions.mjs` |
| parent folder | enclosing abstraction of the folder |

The keys `name`, `kind`, `oldPath`, `removedClasses` and `group` of an entry stay.

## Requirements

- **E11-REQ-09 — Keys:** The shape model and the design model shall list the members of a folder under `innerAbstractions`, in every script that writes or reads them.
- **E11-REQ-09 — Old key:** IF a model holds `children` on a folder, THEN the prepare command and the design check shall refuse it and name the key.
- **E11-REQ-09 — Codes:** The design check shall print the after defect codes of the table.
- **E11-REQ-09 — Contract:** The consumer contract rows of the shape model, `design-model.json` and the output lines of the design check shall name the after names and the release after 0.80.2.
- **E11-REQ-09 — Release note:** The pull request that releases the change shall name the old and the new key and codes, and shall say that a run folder, a results folder and a saved design model written by 0.80.2 or earlier use the old keys and are refused with a message that names the file and the key, and that the review must run again for such a folder.
- **E11-REQ-03 — Scope:** The story shall add the design skill, the shape model and its scripts to `words.wholeScopes`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: What the design check and the shape run find; the report files; `parentPath` of Node and class inheritance words.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-09 | The design and shape tests | All pass with `innerAbstractions` | `node --test` on the review-scripts tests |
| E11-REQ-09 | A model with `children` | Refused with the key name | Negative test |
| E11-REQ-09 | Every `design-model.json` and `shape.json` of the design evals | Prepare and design check give the same defects as before, under the new codes | Run of the 2 scripts, no model |
| E11-REQ-09 | `release.mjs --minor` read without `--write` | Lists the 3 contract rows | Command output |

Verify: Run the design tests, then `release.mjs --minor` without `--write`, and read the rows it lists.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- D512 overrules Winston's point that the folder list is a list of file system entries and stays.
- The version moves with the deploy, not in this story (move-the-version).- Assumption: the release note is the text of the pull request and the contract rows, because the repository holds no changelog.
- Owed by the maintainer: the reader of the contract rows is told the new version before the deploy.
- Decision: 2026-12-23 — no reader of the old keys is kept for a run folder or results folder written by 0.80.2 or earlier, a re-plan included; by D513, the design commands refuse such a folder where they read its abstractions, and the release note of this story says that such a folder and a saved design model are refused.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 00bcd68d.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the design tests and `release.mjs --minor` without `--write`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the maintainer tells the reader of the contract rows the new version before the deploy
  - the release note says that a run folder, a results folder and a saved design model of the old keys are refused with a message, and that the review must run again for such a folder
  - test titles that still say child or parent, such as in `lines-fingerprint.test.mjs` and `code-graph-model.test.mjs`
- 2026-12-30 — stays open: the compare of the design defects of every stored design model and shape, before and after the rename, is not recorded (no record shows the same-output gate of the renamed scripts). The design tests pass and the release notes name the refused key.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the compare of the design defects of every stored design model and shape before and after the rename.
