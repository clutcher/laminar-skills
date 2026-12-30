---
id: 1
type: story
title: "The vocabulary rows of the 4 terms and the whole-word mode of the words check"
parent: epic-book-wording
covers: [E11-REQ-01, E11-REQ-02, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: []
refined: true
hitl: false
risk: medium
---

# The vocabulary rows of the 4 terms and the whole-word mode of the words check

## Description

The vocabulary holds the 4 terms of D512, and the check `words` can report a term that is not written whole, over a list of paths that starts empty. Every later story of the epic writes by these rows and adds its paths to that list.

**Files:** `.claude/skills/run-checklist/data/vocabulary.md`; `.claude/skills/run-checklist/scripts/vocabulary/VocabularyTable.mjs`; `scripts/words/CompoundWords.mjs`; `scripts/checks/words.mjs`; `tests/rules/words.test.mjs`; `tests/rules/vocabularyConsistency.test.mjs`; `.claude/maintainer-settings.json`.

## Requirements

- **E11-REQ-01 — Rows:** The vocabulary shall hold the rows enclosing abstraction (the row in force, widened from "The smallest abstraction whose span holds a given line." to "The smallest abstraction that holds a given line or a given abstraction.", source `book: *Single Level of Abstraction*`), inner abstraction (new, source `book: *Hexagonal Architecture*`), visible part of the abstraction (new, source book, identifier `visiblePart`) and internals of the abstraction (new, source book, identifier `internals`).
- **E11-REQ-01 — Identifier forms:** The rows shall name the identifier forms `enclosingAbstraction`, `enclosingAbstractionId`, `innerAbstractions` and `innerAbstractionIds`.
- **E11-REQ-01 — Retired row first:** The retired row that now holds the word `visible part` (`countVisiblePartsOfTheItem`, `minimumParts`) shall take the word cell `minimum parts`, because each word has 1 row.
- **E11-REQ-01 — Retired words:** The rows shall retire, in the scope of E11-REQ-03, `parent` and `parentId` for enclosing abstraction, `child`, `children`, `childIds` and `childId` for inner abstraction, the field `boundary` for visible part of the abstraction, `contents` for internals of the abstraction (the `Contents:` line of a file stays), `named part` for abstraction, and `sibling` with no new word.
- **E11-REQ-01 — Old rows:** The rows child and named part shall take the status `retired <date>` once no file in scope holds them, and the row sent piece shall give `enclosingAbstraction` and `innerAbstractions` as its examples.
- **E11-REQ-02 — Whole-word tag:** `VocabularyTable.mjs` shall read the tag `whole <compound>` on a retired item, beside `compounds <A> and <B>`.
- **E11-REQ-02 — Hit:** WHEN a bare word of a `whole` item stands outside its compound and outside its allowed senses, the check `words` shall report it in the new defect class `bare-whole-word`, with no first-use allowance and with a message that names the compound, such as `"inner" stands bare; write "inner abstraction"`.
- **E11-REQ-02 — Items:** The rows shall carry `inner [prose, whole inner abstraction]`, `enclosing [prose, whole enclosing abstraction]`, `visible part [prose, whole visible part of the abstraction]` and `internals [prose, whole internals of the abstraction]`, where a `visible part of` or `internals of` compound holds `abstraction` within the next 3 words.
- **E11-REQ-02 — Allowed senses:** The allowed senses shall be `inner class`, `inner one`, `inner methods` and `inner code`, and every other bare use is a hit until a later story rewrites it or records a language or tool word.
- **E11-REQ-03 — Scope:** The setting `words.wholeScopes` of `.claude/maintainer-settings.json` shall list the path globs that the class `bare-whole-word` and the retired words of this epic read, maintainer files included, and shall start empty.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The other classes of `words` and the files they read; a book quote and a code span stay blanked.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-01 | The vocabulary | 4 rows with their sources; no word in 2 rows | `vocabulary-consistency` of the checklist |
| E11-REQ-02 | Test files with a bare, a whole and an allowed use of each term | A hit only on the bare use, in `bare-whole-word` | `node --test .claude/skills/run-checklist/tests/rules/words.test.mjs` |
| E11-REQ-03 | A bare use in a path outside the list, then inside it | No hit, then a hit | Same test file |

Verify: Run `node --test .claude/skills/run-checklist/tests/rules/words.test.mjs` and the checks `words` and `vocabulary-consistency`; all report clean.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- Assumption: `internals` takes the whole-word rule too, because D512 says each term is always written whole; Winston's proposal had no such rule.
- Assumption: `outer` is not searched, because it is no term of D512.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: a0a68d2b.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (words.test, the checks `words` and `vocabulary-consistency`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - the words check reads only markdown, so identifiers of scripts need their own test over the renamed paths
- 2026-12-30 — done. Verify: `node --test` on `.claude/skills/run-checklist/tests/rules/*.test.mjs` passes 272 of 272, `words.test.mjs` among them; `check.mjs --all` reports 0 defects, the checks `words` and `vocabulary-consistency` included.
