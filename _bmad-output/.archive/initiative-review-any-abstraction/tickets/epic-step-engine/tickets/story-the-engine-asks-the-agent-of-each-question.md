---
id: 17
type: story
title: "The engine asks the agent of each question"
parent: epic-step-engine
covers: [E13-REQ-34, E13-REQ-35, E13-REQ-36]
okrs: []
invariants: [INV-6, INV-10, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [16]
refined: true
hitl: false
risk: high
---

# The engine asks the agent of each question

## Description

A call goes to the agent of its question and holds only the text under review. `answerer.md` leaves, another checks folder brings its own agents, and the cost plan takes the measured numbers. `R/` stands for `plugins/laminar/skills/abstraction-review/`, `T/` for `.claude/skills/run-checklist/tests/`, and `C/` for `.claude/skills/run-checklist/`.

## Files

- R/scripts/ask/QuestionAgents.mjs (new): `addQuestionAgents(checks, checksFolder, sessionAgentsFolder)` puts `agentType` and `agentText` on each step, or stops
- R/scripts/ask/StageCalls.mjs: the constants of the answerer leave, and a call takes both values from its step; MessageText.mjs: `questionText` and `TEXT_HEADING` leave the message; CostPlan.mjs: `STARTING_QUESTION_AVERAGES` with `newTokens` 1,750, `outputTokens` 620 and `cacheReadTokens` 1,740, and a comment that names the measure
- R/scripts/cli/PlannedRun.mjs, LaterCommands.mjs: the agents after `readChecksOfTheFolder`, the path of the session agents in the choices of the plan, no text of the answerer in the plan hash
- plugins/laminar/agents/abstraction-review/answerer.md (deleted) and its line in plugins/laminar/.claude-plugin/plugin.json
- R/SKILL.md, R/reference.md: the agents, the message, the hash and `--checks-folder`
- C/data/vocabulary.md: the rows question file, answer, question call, call message, text under review, call hash and plan hash
- plugins/laminar/evals/stage-costs-of-a-run.mjs: the stage of a call from its label alone; plugins/laminar/evals/abstraction-review/README.md and .claude/skills/run-eval/SKILL.md, where they say that all questions share 1 agent, and how a setup gets its agents
- C/scripts/fake-run/: the agent names, the count of 40 agents in the manifest, and generated agents for the 3 other setups in the scratch folder of the run

## Requirements

- **E13-REQ-34 — Agent of a step:** A step shall name only its question, the engine shall derive the agent type and the agent file from it in 1 module, and the message shall hold only the text under review, with no question and no heading; `answerer.md` and every mention of it shall be gone.
- **E13-REQ-35 — Another checks folder:** WHEN `plan` gets a checks folder that is not the shipped one, it shall take the agents from `.claude/agents/` of the folder where the command runs, never from the repository under review, and keep that path in `plan.json`; IF the agent file of a question is missing, THEN `plan`, `next` and `results` shall stop, name that file, and say in plain words that the plugin must be installed again, or that the agents of the given checks folder must be written first, and that a new session must start.
- **E13-REQ-36 — Hash and cost of a call:** The call hash and the plan hash shall cover the whole agent file of the question, and the cost plan shall take the averages of the cache probe: 1,130 tokens written, 620 output and 1,740 read from the cache for each question call.

## Tests to write

- T/abstraction-review/question-agents.test.mjs (new): the shipped folder gives `laminar:abstraction-review-<question>`; another folder gives `ab-arm-<name>-<question>` from the session folder; a missing file and a file with an old question each stop and say in plain words what to do; the repository under review is never read for agents
- stage-calls.test.mjs: 2 questions have 2 agent types; a changed question changes the hash of its own calls only; 2 checks with the same question and fields share 1 call
- message-text.test.mjs: the message starts with the first field and holds no question and no heading
- cost-plan.test.mjs: 386 calls on Haiku cost $0.18; plain-interface.test.mjs: `next` takes the agents from the path in `plan.json`, also from another working folder
- agent-defaults.test.mjs without the answerer; stage-files.test.mjs and document-grade.test.mjs with the new agent types

## Invariants & Boundaries

- Binding invariants: `INV-6`, `INV-10`, `INV-12`
- Must not change: the code review and its judges (INV-10), the workflow `abstraction-review-ask`, which already takes the agent type from each call, and the extraction.
- Fixed by a ruling: D519; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-34 | A search for `answerer` and `ANSWERER` outside the records, the plans and `.workspace/` | No hit but the retired row of the vocabulary | `git grep` |
| E13-REQ-35 | The module and its tests | The 2 places of the agents, and the stop | Read, tests in story 10.1 |
| E13-REQ-36 | CallHash, PlannedRun and CostPlan | Both hashes cover the agent text; the averages are the ones of the design | Read, tests in story 10.1 |

Verify: Read 1 stage file by hand from the tests: each call names the agent of its question, and its message holds only fields.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1 to 3
- measure, local, not published — .workspace/reports/2026-12-24-cache-probe.md
- source — docs/records/decisions.md, D495, D519, D522

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- Decision: 2026-12-24 — a checks folder that is not shipped has no agent in the plugin, and AD-7 keeps it a maintainer option, so its agents are project agents of the session. A fallback that puts the question into the message is rejected, because it would be a second way to ask (D519).
- Decision: 2026-12-24 — the loader `CheckFolder` learns nothing of agents, because the rules checks and the graders read a checks folder with no run.
- Decision: 2026-12-24 — the averages come from 2 of 10 questions with 3 or 4 calls each; the first graded run of phase 2 replaces them.
- Risk: Claude Code reads agent files at the start of a session, so a run in the session that generated an agent asks the older text; `reference.md` says to start a new session.
- 2026-12-24 — written in phase 1 (D495, D519), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
