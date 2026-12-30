---
id: 8
type: story
title: "The maintainer rules and skills in the 4 terms"
parent: epic-book-wording
covers: [E11-REQ-10, E11-REQ-03]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2, 4, 6, 7]
refined: true
hitl: false
risk: medium
---

# The maintainer rules and skills in the 4 terms

## Description

The files that the team and its agents work by use the 4 terms, so new text is written with them.

**Files:** `.claude/rules/prose.md` (section 5), `review-scripts.md` (the sentence on `change` on the child of a folder) and the other rules files that name the structure of an abstraction; `.claude/skills/run-checklist/` (`data/vocabulary.md` header and the rows that stories 1 to 7 did not touch, such as sent piece and abstraction id), `run-eval`, `audit-agent-bodies`, `check-consistency` and `test-agent-wording` where they name it; the names and messages of maintainer scripts and tests that mean an abstraction.

Before and after: parent becomes enclosing abstraction, child becomes inner abstraction, the field boundary becomes visible part of the abstraction, contents becomes internals of the abstraction, named part becomes abstraction, `parent folder` becomes enclosing abstraction of the folder.

## Requirements

- **E11-REQ-10 — Maintainer text:** Each file of `.claude/rules` and `.claude/skills` shall name the structure of an abstraction with the 4 terms, written whole.
- **E11-REQ-10 — Kept senses:** IF a word belongs to a language or a tool, such as `path.parent`, a parent commit or a child process, THEN it shall stay.
- **E11-REQ-03 — Scope:** The story shall add `.claude/rules` and the maintainer skills to `words.wholeScopes`, without `vocabulary.md`, whose Retires column holds the old words.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: The decisions record, the records under `.claude/skills/test-agent-wording/records/`, tickets, and any rule's meaning.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-10 | The maintainer files | No hit of `words` in the added scope | Check `words` |
| E11-REQ-10 | `rg -n -w 'parent\|child\|children\|named part' .claude/rules .claude/skills --glob '*.md'` | Only kept senses and the Retires cells | Read |
| E11-REQ-10 | The maintainer tests | All pass | Checklist |

Verify: Run the checklist and read the grep of the table.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- Assumption: a `.claude/rules` change is a change of words only; no rule becomes narrower or wider.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 9a6b38d1.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist and the grep of the table), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - none beyond the run; the words that were left out of the scope here were taken in by stories 11.9 and 11.10
- 2026-12-30 — done. Verify: `check.mjs --all` reports 0 defects and the full checklist ran clean on the pushed content of release 0.80.3 (.workspace/prepare-release/0.80.3.md, local, not published); a read of the grep of `.claude/rules` and `.claude/skills` finds only git, tool and process senses, a fixture, and the retired keys that the consumer contract names as retired.
