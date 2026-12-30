---
id: 4
type: story
title: "The expected-abstractions tables, the eval README and the run-eval reader and grade in the new words"
parent: epic-book-wording
covers: [E11-REQ-06, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# The expected-abstractions tables, the eval README and the run-eval reader and grade in the new words

## Description

The eval files and the readers of the skill `run-eval` use the new column, keys and version, before any frozen abstractions file is written.

**Files:** `plugins/laminar/evals/abstraction-review/*/expected-abstractions.md` and `README.md`; `.claude/skills/run-eval/scripts/abstraction-eval/ExpectedAbstractionsTable.mjs`, `ExtractionMeasure.mjs`, `FlipMeasure.mjs`, `FrozenAbstractions.mjs`; the grade of the judge results and `plugins/laminar/evals/grade-document.mjs` where they read a renamed key; `.claude/skills/run-eval/tests/`; `.claude/skills/run-eval/SKILL.md` where it names a renamed key.

Names: table column `Parent` becomes `Enclosing abstraction`; the reader's `parentId` becomes `enclosingAbstractionId`; `childId` in the flip measure becomes `evidence.innerAbstractions[].id`.

## Requirements

- **E11-REQ-06 — Tables:** Each `expected-abstractions.md` shall have the columns `Id`, `Name`, `Lines`, `Enclosing abstraction` and `Decision`, with its rows unchanged.
- **E11-REQ-06 — Readers:** The readers, measures and grade of `run-eval` shall read the after names of story 2 and abstractions file version 3.
- **E11-REQ-06 — Old column:** IF a table holds the column `Parent`, THEN the reader shall stop with 1 line that names it.
- **E11-REQ-03 — Scope:** The story shall add the eval README and its script paths to `words.wholeScopes`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The fixtures `document.md`, the expected rows, the lines and the ids.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-06 | The tests of `run-eval` | All pass with the new names | `node --test .claude/skills/run-eval/tests/` |
| E11-REQ-06 | A table with the column `Parent` | Stops with its reason | Negative test |
| E11-REQ-06 | Every table of the eval cases | Each parses; row count unchanged | The extraction measure's reader, no model |

Verify: Run the tests of `run-eval` and the integrity pass; both pass.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- No frozen file and no stored result of the new engine exists, so no reader of the old form is kept.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 11b63276.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the tests of `run-eval` and the integrity pass), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the 13 expected tables are outside the words scope, because they hold copied fixture text
  - a test of the script identifiers of `run-eval`, because the words check reads only markdown
- 2026-12-30 — done. Verify: `node --test .claude/skills/run-eval/tests/*.test.mjs` passes 302 of 302; `eval-integrity/check-documents.mjs` reports 25 OK, 0 BROKEN, 25 cases.
