---
id: 1
type: story
title: "The question on the name leaves"
parent: epic-settled-engine
covers: [E15-REQ-01, E09-REQ-89]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The question on the name leaves

## Description

The question on who settles a name leaves the engine entirely, with the state `kept out`, the mark `settledHere` and every text that names them. No question filters a result before the report (D524 m), so the report shows a finding on a name also where another system settles it.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/: checks/NameQuestion.mjs and ask/LinesOfTheName.mjs (delete), and the places that section 9 of the flows names
- plugins/laminar/agents/abstraction-review/analyse-abstractions/every-check/who-settles-the-name.md (delete) and plugins/laminar/.claude-plugin/plugin.json
- plugins/laminar/skills/abstraction-review/SKILL.md, reference.md, abstraction-model.md
- plugins/laminar/evals/grade-document.mjs, plugins/laminar/evals/abstraction-review/README.md and the abstractions files of the evals that hold `settledHere`
- .claude/skills/run-checklist/scripts/checks/questionAgents.mjs, scripts/fake-run/ask-fake-run.mjs and ask-fake-shop.mjs, data/vocabulary.md

**Depends on:** nothing. **May run beside:** 10.50 and 10.51.

## Requirements

- **E15-REQ-01 — No question on the name:** The engine shall ask no question that filters a result before the report, so the question `who-settles-the-name`, the state `kept out` and the mark `settledHere` shall leave together (D524 m).
- **E09-REQ-89 — Asked once by default:** The engine shall ask a question 1 time by default, and every question of this review shall be asked 1 time (D524 k).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-01 | A search of the tree for the name question, `kept out`, `settledHere`, `linesOfTheName` | Hits only in records and written tickets | Search |
| E09-REQ-89 | `plan` on a stored abstractions file | 1 call for each step, none 3 times | Run by hand, at no model cost |
| E15-REQ-01, stored file | An abstractions file with `settledHere` | Refused, and no file of the evals holds the mark | Run by hand |

Verify: A search finds no name question, kept out state or settledHere outside records and written tickets.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 9, which lists every file and change
- source — docs/records/decisions.md, D524

## Notes

- State on 2026-12-25: uncommitted edits of this removal stand in the tree, so a builder reads them first and finishes what is left.
- Open question: whether the wording-test record of the removed agent stays as history; the record check decides.
- The test files that section 9 names belong to story 15.23.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: a search of plugins, the maintainer skills, the rules and `AGENTS.md` for `who-settles-the-name`, `kept out`, `settledHere`, `linesOfTheName` and `NameQuestion` finds the name question only in a wording-test record; the other hit of `kept out` is an unrelated sentence of the skill code-style.
