---
id: 17
type: story
title: "The vocabulary rows, the maintainer settings and the generic body form of the smaller engine"
parent: epic-thin-slice
covers: [E01-REQ-05, E01-REQ-20, E01-REQ-22, E01-REQ-23]
okrs: []
invariants: [INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The vocabulary rows, the maintainer settings and the generic body form of the smaller engine

## Description

Step 1 of the order of work: the records and the rules that every later step reads. The vocabulary rows come before any shipped file uses a new word, and the generic judge body takes the short form of D498.

## Requirements

- **E01-REQ-05 — Generic body form:** The rules of form of agent bodies in `.claude/rules/agent-bodies.md` shall hold the generic judge body form of AD-22 with 1 shared block, no Read step and no confidence rule, and the rules checks shall cover the folder of the generic judges.
- **E01-REQ-20 — Vocabulary first:** Each new word of the smaller engine shall have its row in the vocabulary before any shipped file uses it, and each retired word of the old engine shall be marked retired for this engine.
- **E01-REQ-22 — Words that stay with the code review:** The vocabulary shall change the rows relation, possible finding and item so that they say they stay words of the code review beside the new sense of the abstractions file.
- **E01-REQ-23 — Behaviour fields and ruled sentences:** `laminarCheck` shall stand in `behaviourFields` of `.claude/maintainer-settings.json` so the commit gate hashes it, and `ruled-sentences.md` shall hold no entry of the generic refuter or verifier.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`
- Must not change: the rules that are narrower than the book, which the book's author decides (`.claude/rules/authority.md`), and any rule of the code review.
- Fixed by a ruling: the new words and the retired words of the architecture, section Maintainer setup; 1 shared block in place of 3 in the generic body form (D498, AD-22); `laminarCheck` in `behaviourFields` (D501).
- Touch point: `.claude/skills/run-checklist/data/vocabulary.md`, `.claude/rules/agent-bodies.md`, `.claude/maintainer-settings.json`, `.claude/skills/run-checklist/data/ruled-sentences.md`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-20 | The vocabulary file | Each word of the architecture list has its row, and each retired word is marked retired for this engine | Read |
| E01-REQ-22 | The rows relation, possible finding and item | Each row says it stays a word of the code review | Read |
| E01-REQ-05 | `agent-bodies.md` | The generic form holds 1 shared block, no Read step and no confidence rule | Read |
| E01-REQ-23 | The settings file and the ruled sentences | `laminarCheck` stands in `behaviourFields` and no entry of the generic refuter or verifier remains | Read |

Verify: Read each file against the table Maintainer setup and the word list of the architecture; the builder runs no checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-2, AD-3, AD-7, AD-22
- source — docs/records/decisions.md, D498, D501, D503

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: a0a68d2b.
- Run owed in phase 2: story 10.1 (checklist, rules checks, tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - rulesBodies still lists generic judge-*.md; the words-entries and quotes checks read a '* rules' section and need 'The failure'
  - many in-force vocabulary rows still name the old engine (tier, guide sentence, judge file, judge plan, call id, missing call, place check, shown places, cost plan, judge return, decided scope, review result, item path, item id, items file, decision index)
  - body-form, ruled-sentences and guide-records checks and their tests still read the old headings and the old record
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.1 of epic step-engine replaces the words, the settings and the body form. The text above stays as the record of what was written.
- 2026-12-30 — Open: the full checklist ran clean on the released content of 0.80.3, but no line records the read of each file against the table Maintainer setup and the word list of the architecture.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of each file against the table Maintainer setup and the word list of the architecture.
