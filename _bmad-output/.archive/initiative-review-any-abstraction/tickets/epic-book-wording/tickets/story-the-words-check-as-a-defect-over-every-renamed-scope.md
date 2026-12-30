---
id: 10
type: story
title: "The words check as a defect over every renamed scope"
parent: epic-book-wording
covers: [E11-REQ-12]
okrs: []
invariants: [INV-1]
context: [_bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md]
after: [2, 3, 4, 6, 7, 8, 9]
refined: true
hitl: false
risk: medium
---

# The words check as a defect over every renamed scope

## Description

Each story adds its own paths to `words.wholeScopes` as it lands. This story closes the list: it renames what no other story owns and reads that the list covers the plugin and the maintainer setup.

**Files:** `.claude/maintainer-settings.json`; `plugins/laminar/skills/code-style/` (such as "inner name" in `references/naming.md`, and "inner call", "inner step" in others), `plugins/laminar/skills/check-conventions/`, `plugins/laminar/skills/review/SKILL.md`, `README.md`, `plugins/laminar/evals/README.md`; the vocabulary rows that still wait for their retired status.

## Requirements

- **E11-REQ-12 — Full scope:** `words.wholeScopes` shall cover `README.md`, `plugins/laminar/` without the eval fixtures, and `.claude/rules` and `.claude/skills` without `vocabulary.md` and the wording-test records.
- **E11-REQ-12 — Defect:** The class `bare-whole-word` and the retired words of this epic shall be a defect over that scope, with no advisory phase.
- **E11-REQ-12 — Left files:** Each shipped file that no other story of this epic owns shall name the structure of an abstraction with the 4 terms.
- **E11-REQ-12 — Identifiers:** IF a script in scope names an abstraction with a retired word, THEN the retired-words test shall fail.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words)
- Must not change: Book quotes, code spans, eval fixtures, the decisions record and the tickets.
- Done and in-review stories, the decisions record, book quotes and eval fixtures keep their words.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-12 | The whole scope | 0 hits of `words` | Checklist |
| E11-REQ-12 | 1 bare `inner` added to a shipped file in a test | 1 defect | Test |
| E11-REQ-12 | `rg -n 'parentId\|childIds\|childId\|folders\[\]\.children\|named part' plugins .claude/rules .claude/skills` | Only Retires cells, records and negative tests | Read |

Verify: Run the checklist on the final tree and read the classes `words` and `vocabulary-consistency`; both clean.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-book-wording/epic-book-wording.md, section Requirements
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-book-wording-of-the-abstraction-model.md
- source — docs/records/decisions.md, D512

## Notes

- Phase 1 writes only and runs nothing (D495): every check of the Verification table runs later, by story 10.1 of epic test-evaluate-fix; no paid run here.
- D512: the reach widens with each step, so stories 2 to 9 each add their paths; this story is the last widening.
- 2026-12-23 — written in phase 1 for the book words of D512 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: 00bcd68d.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (the checklist on the final tree and the same-output gate of the renamed scripts) and story 10.21 (the writer A/B of the reworded writer body and code-style files), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - for review: `retired-words.test.mjs` keeps a name that holds an allowed sense of 2 or more words, and no test covers it
- 2026-12-30 — stays open: the writer A/B of story 10.21 has not run, and no record shows the same-output gate of the renamed scripts. The checks are clean.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the same-output compare of the renamed scripts and the writer A/B of story 10.21, which stays open as its own ticket.
