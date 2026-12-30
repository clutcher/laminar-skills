---
id: 9
type: story
title: "The 5 commands and the skill files of the step engine"
parent: epic-step-engine
covers: [E13-REQ-17, E13-REQ-18]
okrs: []
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [8]
refined: true
hitl: false
risk: medium
---

# The 5 commands and the skill files of the step engine

## Description

Building step I (wave 5). The commands, the skill files and the manifests; the 4 judge agent files, WorkflowArgs and SaveCommands leave. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/scripts/cli/
- R/SKILL.md, reference.md, abstraction-model.md
- plugins/laminar/.claude-plugin/plugin.json, plugins/laminar/plugin.json
- the 4 judge-*.md agent files (out)
- tests plain-interface under T/abstraction-review/
- the hook text of story 8.1

## Requirements

- **E13-REQ-17 — 5 commands:** The runner shall hold exactly the commands `outline`, `abstractions`, `plan`, `next` and `results`, and `next` shall start a stage only after `next --approved` recorded the yes of the user on that plan.
- **E13-REQ-18 — Skill and plugin:** The skill files, the hook text and both plugin manifests shall name the 5 commands and the agents of the questions (E13-REQ-30), and no file of the 4 judge agents shall remain.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-10`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-17 | The files of this story | 5 commands holds | Read |
| E13-REQ-18 | The files of this story | Skill and plugin holds | Read |

Verify: Read the commands and the skill files against section 2; no file names a removed command or agent.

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
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
