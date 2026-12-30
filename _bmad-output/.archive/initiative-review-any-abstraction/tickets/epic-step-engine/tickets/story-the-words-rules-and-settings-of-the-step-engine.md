---
id: 1
type: story
title: "The words, rules and settings of the step engine"
parent: epic-step-engine
covers: [E13-REQ-01, E13-REQ-02]
okrs: []
invariants: [INV-1, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The words, rules and settings of the step engine

## Description

Building step A (wave 1). The words, the ruled sentences, the rules and the settings that every later step reads. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- .claude/skills/run-checklist/data/vocabulary.md
- .claude/skills/run-checklist/data/ruled-sentences.md
- .claude/rules/agent-bodies.md
- .claude/maintainer-settings.json

## Requirements

- **E13-REQ-01 — Words first:** The vocabulary shall hold a row for each new word of the step engine, such as check, step, question file, stage, call and answer, before any shipped file uses it, and shall retire the words of the engine that D519 removes.
- **E13-REQ-02 — Rules and settings:** The ruled sentences, the rules on agent bodies and the maintainer settings shall hold the form of the question files and of the agent that a script generates from each of them (E13-REQ-30), and no rule of the generic judge body or of the key `laminarCheck`.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-01 | The files of this story | Words first holds | Read |
| E13-REQ-02 | The files of this story | Rules and settings holds | Read |

Verify: Read the rows and the rules against the words of the design; no shipped file uses a word with no row.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — the changed D519 gives each question an agent of its own; stories 13.16 and 13.17 replace the 1 answering agent that this story wrote.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
