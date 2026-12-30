---
id: 7
type: story
title: "The question files of the text and of the checks, and their agents"
parent: epic-extraction-by-scripts
covers: [E14-REQ-28, E14-REQ-29, E14-REQ-30]
okrs: []
invariants: [INV-4, INV-6, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [4, 6, "13.16"]
refined: true
hitl: false
risk: high
---

# The question files of the text and of the checks, and their agents

## Description

Story 14.7 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- R/find-abstractions/what-each-column-holds.md, what-each-list-item-is.md, which-things-are-named.md, which-rules-are-stated.md, how-things-relate.md, what-is-said-of-each-thing.md (new)
- R/analyse-abstractions/incomplete-mental-model/which-tests-contradict-it.md (new), who-changes-it-without-the-owner.md
- their agent files under plugins/laminar/agents/abstraction-review/, by the generator
- the generator and the rules check `question-agents` of story 13.16, for the second folder
- plugins/laminar/.claude-plugin/plugin.json
- the scopes of .claude/maintainer-settings.json

## Requirements

- **E14-REQ-28 — Question files:** The 6 files of `find-abstractions/`, `which-tests-contradict-it.md` and the changed `who-changes-it-without-the-owner.md` shall hold the texts of sections 5.3, 6.6 and 6.7 of the architecture byte for byte.
- **E14-REQ-29 — Agents:** Each question of the text and of the checks shall stand in 1 place only, its agent file, on Haiku at low effort with no tools, listed in `plugin.json`, with a question of the text in the folder `find-abstractions/`, and edited directly (D519).
- **E14-REQ-30 — No bakery in an eval case:** Before any wording test, a grep of the eval cases shall find no case that uses a bakery, because the question files use it as their example.

## Tests to write

- T/agent-defaults.test.mjs
- the body form check
- the tests of the generator and of the check `question-agents` for the second folder

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-6`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-28 | Read against the files; the tests run in story 10.1 |
| E14-REQ-29 | Read against the files; the tests run in story 10.1 |
| E14-REQ-30 | Read against the files; the tests run in story 10.1 |

Verify: Done when the 8 question files and their agents stand written, each file is read against the architecture, and the bakery grep of the eval cases finds nothing.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — each question gets an agent of its own (D519, D523 b); a changed question file needs its wording-test record before the branch lands, which phase 2 makes (story 10.3).
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
