---
id: 2
type: story
title: "The scripts, keys, pieces, CEL names, labels and answer keys of the review of any abstraction"
parent: epic-book-wording
covers: [E11-REQ-04, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [1]
refined: true
hitl: false
risk: high
---

# The scripts, keys, pieces, CEL names, labels and answer keys of the review of any abstraction

## Description

The scripts and workflows of the review of any abstraction name the structure of an abstraction with the new keys, pieces and labels, and the abstractions file takes version 3.

**Files:** `plugins/laminar/skills/abstraction-review/scripts/` (`abstractions/`, `checks/`, `plan/`, `results/`, `render/`, `extract/document/`, `extract/code-run/`); `plugins/laminar/workflows/abstraction-review-extract.js` and `abstraction-review-judge.js`; the tests and fixtures under `.claude/skills/run-checklist/tests/abstraction-review/`; `.claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`.

| Before | After |
| --- | --- |
| `parentId`, `childIds` | `enclosingAbstractionId`, `innerAbstractionIds` |
| fields `boundary`, `contents` | `visiblePart`, `internals` |
| pieces and CEL names `parent`, `children` | `enclosingAbstraction`, `innerAbstractions` |
| `abstraction.boundary`, `abstraction.contents` | `abstraction.visiblePart`, `abstraction.internals` |
| labels `Parent:`, `Children:` | `Enclosing abstraction:`, `Inner abstractions:` |
| labels `Boundary:`, `Contents:` | `Visible part of the abstraction:`, `Internals of the abstraction:` |
| `evidence.children[].childId` | `evidence.innerAbstractions[].id` |
| extractor output `parent`, `boundary`, `contents` | `enclosingAbstraction` (as `ref`, `name` or `sectionId`), `visiblePart`, `internals` |
| `ABSTRACTIONS_FILE_VERSION = 2` | `3` |
| `CHILD_ANSWER_KEYS`, `CHILD_ANSWERS` | `INNER_ABSTRACTION_ANSWER_KEYS` (`id`, `answer`, `serves`), `INNER_ABSTRACTION_ANSWERS` |
| `A_CHILD_ANSWER_SCHEMA`, `A_PARENT_SCHEMA` | `AN_INNER_ABSTRACTION_ANSWER_SCHEMA`, `AN_ENCLOSING_ABSTRACTION_SCHEMA` |
| `listSegmentsOfTheChildren`, `createParentPiece`, `createChildMember` | `listSegmentsOfTheInnerAbstractions`, `createEnclosingAbstractionPiece`, `createInnerAbstractionMember` |
| `listChildrenThatAreNotRemoved`, `findParentKey…` | `listInnerAbstractionsThatAreNotRemoved`, `findEnclosingAbstractionKey…` |
| `listChildSections` (outline) | `listSubsections`, with a row subsection |
| `children` of `FrontmatterFields.mjs` (YAML nesting) | `nestedFields` |

`name` stays. The `answer` values `part` and `detail` stay. Every other identifier with Parent, Child, Boundary or Contents for an abstraction follows the same rule.

## Requirements

- **E11-REQ-04 — Keys:** The abstractions file, the declarations reader, the message builder, the answer checks and the workflows shall use the after names of the table, and no before name for an abstraction.
- **E11-REQ-04 — Version:** The abstractions file shall have version 3, and IF a file holds another version, THEN the abstractions step shall refuse it with 1 line.
- **E11-REQ-04 — Old key:** IF a file or a declaration holds `parentId`, `childIds`, `boundary`, `contents`, `parent` or `children`, THEN the script shall refuse it with the name of the key or piece.
- **E11-REQ-03 — Scope:** The story shall add the scripts and workflows it renames to `words.wholeScopes` and to the path scope of the retired-words test.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: File system words such as a parent folder path in `RunFolders.mjs`; the ids of abstractions; what each check decides.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-04 | The unit tests of the engine with the new names | All pass; the message of 1 UP1 call prints the 4 labels whole | `node --test` on `tests/abstraction-review/` |
| E11-REQ-04 | A file of version 2, and a file with `childIds` | Each refused with its reason | Negative tests |
| E11-REQ-04 | The fake run of the 2 workflows | Passes on the new schemas | `workflow-fake-run.mjs` |
| E11-REQ-03 | `rg -w 'parentId\|childIds\|childId\|parent\|children'` on the engine scripts | Only file system, YAML parser or JavaScript senses | Read |

Verify: Run the tests of `tests/abstraction-review/`, the fake run and the retired-words test; all pass.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- The judge files still send `parent` and `children` until story 3, so stories 2 and 3 are both landed before any run.
- Assumption: `listSubsections` for the outline, by Winston's review; D512 names no word for a section of the outline.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the tests of `tests/abstraction-review/`, the fake run and the retired-words test), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the fake run of the checklist covers no workflow of the review of any abstraction; story 10.1 decides how the new schemas are shown to pass
  - the vocabulary row of child is narrowed only for the code review folder sense, so read it in the words check
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.3 and 13.5 of epic step-engine replaces the CEL names, pieces and answer keys. The text above stays as the record of what was written.
- 2026-12-30 — done. Verify: `node --test` on `.claude/skills/run-checklist/tests/abstraction-review/*.test.mjs` passes 2067 of 2067 and on `review-scripts/*.test.mjs` 4481 of 4482 with 1 skip, the retired-words test among them; `fake-run/workflow-fake-run.mjs` and `fake-run/ask-fake-run.mjs` exit 0. D519, D520 and D523 replaced later the CEL names, pieces, answer keys and file version that this story names.
