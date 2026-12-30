---
id: 22
type: story
title: "The free trial of the file passing"
parent: epic-test-evaluate-fix
covers: [E09-REQ-47, E09-REQ-53]
okrs: []
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["epic-step-engine", "epic-extraction-by-scripts", "epic-thin-slice", "epic-extraction-and-coverage", "epic-eval-documents", "epic-skill-and-trigger", "epic-bmad-hook-spike", "epic-design-guide", "epic-book-wording", "epic-rulings-of-the-write-phase"]
refined: true
hitl: true
risk: high
---

# The free trial of the file passing

## Description

The first step of phase 2: the workflow loads the real stage files of an eval document, that of text stage 1 and 1 of the checks, returns the count of the calls of each and asks none, and the task output file that Claude Code writes is read, once in a session and once headless. It proves the passing of files before anything rests on it. Its session and its headless run load the plugin of the branch and prove it first, and every later run of phase 2 does the same.

## Requirements

- **E09-REQ-47 — Free trial first:** Before any other step of phase 2, the workflow shall load a real stage file, return the count of its calls and ask none of them, and the task output file shall be read, once in a session and once headless, on the go of the maintainer with its estimate stated first; IF 1 of the 3 parts fails, THEN only the change that section 2 of the design names for it shall be made (D519).
- **E09-REQ-53 — Plugin of the branch:** WHEN a step of phase 2 runs a skill, an agent or a workflow of the branch, in a session or headless, the session shall load the plugin of the branch for that session only, with `claude --plugin-dir <repository>/plugins/laminar`, because this repository loads the published plugin 0.80.2, which holds neither `abstraction-review` nor `abstraction-guide`. Before that step, the session shall prove that the loaded plugin is the one of the branch: it lists the skill `abstraction-review` and the workflow `abstraction-review-ask` from that folder. A headless run shall name the tools that it needs.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Fixed by a ruling: the free trial is the first step of phase 2 (D519).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Large stage file | A stage file that does not load | `StageFiles` writes several files that the workflow loads in a loop | Trial |
| Nested script | `workflow({ scriptPath })` does not run | `StageFiles` returns the calls for the arguments in small groups, and 1 section of `SKILL.md` changes | Trial |
| Return file | The task output file is missing or unreadable | The session writes the return to a file for the same `--return`, and 1 sentence of `SKILL.md` changes | Trial |
| E09-REQ-53 | A session and a headless run, each with `claude --plugin-dir <repository>/plugins/laminar` | The skill `abstraction-review` and the workflow `abstraction-review-ask` are listed from that folder, and the headless run names the tools that it needs | Read of the listed skills and workflows, before the trial |

Verify: Done when the loaded plugin is proven to be the one of the branch in a session and headless, and when the count of calls is read back in a session and headless, or the 1 named change for each failed part is made and the trial passes.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, sections 2, 5 and 6
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: no call of a stage is asked, and the headless session costs tokens, so the trial starts only on the go of the maintainer, with its estimate stated first and its measured cost after.
- E09-REQ-53 holds for all later runs of phase 2.
- Decision: 2026-12-24 — D523: the free trial covers the stage files of the 2 text stages of the extraction, which replace the extract stage.
- 2026-12-24 — trial result: in the main session, and headless with `--add-dir` or a read rule, the workflow loaded the real stage file of the cheese shop document and returned 11 calls; no call was asked, and the output file was read back with the answers under `result`. The headless run listed the skills, the workflow and the 17 question agents from the branch folder. In the main session the plugin of the branch was not proven, so E09-REQ-53 is open there. The default temporary folder is refused, which changed `SKILL.md` (D519). Measured cost: about $0.024 for 4 headless sessions.
- Status: 2026-12-25 — in progress: the result above stands, and the proof of the plugin of the branch in a normal session (E09-REQ-53) is open.
- Decision: 2026-12-25 — this story waits for story 15.24. The listing of the agents and the open proof of E09-REQ-53 are done again on the tree of phase 1.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: a headless session with `--plugin-dir` listed the plugin laminar only from this tree (source `laminar@inline`), with both skills, the workflow `abstraction-review-ask` and all 39 question agents, equal to the 39 agent files. Measured cost: $0.0051.
- 2026-12-26, open: the same look in a normal session, which a person starts (E09-REQ-53), and the check of the agent bodies from the transcripts of the first paid run.
- 2026-12-30 — `after` no longer names epic generic-judges, which is dropped; epic step-engine, already named, holds its work.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the look at the agents in a normal session, because every released run has passed its files since.
