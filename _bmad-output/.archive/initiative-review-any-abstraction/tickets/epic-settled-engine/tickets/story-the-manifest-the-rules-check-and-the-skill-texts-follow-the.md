---
id: 9
type: story
title: "The manifest, the rules check and the skill texts follow the ids"
parent: epic-settled-engine
covers: [E09-REQ-70, E15-REQ-12]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [4, 6, 7, 8, 11, 12, 13, 21]
refined: true
hitl: false
risk: medium
---

# The manifest, the rules check and the skill texts follow the ids

## Description

The manifest, the rules check on question agents, the vocabulary, the fake runs and the skill texts name every agent, check and question as the engine does after stories 15.4 to 15.8.

**Files.**

- plugins/laminar/.claude-plugin/plugin.json and plugins/laminar/plugin.json
- .claude/skills/run-checklist/scripts/checks/questionAgents.mjs, scripts/fake-run/ask-fake-run.mjs and ask-fake-shop.mjs, data/vocabulary.md
- plugins/laminar/skills/abstraction-review/SKILL.md, reference.md, abstraction-model.md

**Depends on:** 15.4, 15.6, 15.7, 15.8, 15.11, 15.12, 15.13, 15.21. **May run beside:** 15.5, 15.10, 10.50, 10.51, 15.19, 15.20.

## Requirements

- **E09-REQ-70 — 1 id for 1 question:** Each question shall have 1 id, a 2-letter marker and a number, the name of its agent file shall start with that id, and the rules check shall report a question with no id, an id on 2 questions and a file outside its folder (D524 a, d, n).
- **E15-REQ-12 — Names everywhere:** The plugin manifest, the skill files and the vocabulary shall name each agent, check and question as the engine does.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-70 | The tree, and a copy with a question with no id, 1 id on 2 questions, a file in the wrong folder | No defect on the tree, 1 defect for each planted one | Rules check `question-agents`, run by hand |
| E15-REQ-12 | A search for an old check id or agent name | Hits only in records and written tickets | Search |

Verify: The rules check on question agents reports nothing on the tree.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1 and 7; _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 8
- source — docs/records/decisions.md, D524

## Notes

- Open question: whether a moved agent file with an equal body keeps its wording-test record. Today a moved file asks for a new paid record. It is ruled before story 10.3 runs.
- This story corrects the vocabulary rows `check id`, `check file` and `check declaration` and adds the rows for the question id and the script of a failure.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: `node .claude/skills/run-checklist/scripts/check.mjs --all` reads 44 files for `question-agents` and ends with 0 defects.
