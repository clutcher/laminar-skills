---
id: 2
type: story
title: "1 script stands for each failure, and a check is named as PF/misleadingName"
parent: epic-settled-engine
covers: [E09-REQ-65, E09-REQ-66, E15-REQ-02, E09-REQ-69, E09-REQ-83, E09-REQ-84]
okrs: []
invariants: [INV-7, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1]
refined: true
hitl: false
risk: high
---

# 1 script stands for each failure, and a check is named as PF/misleadingName

## Description

The loader reads 1 script for each failure from `analyse-abstractions/<group>/<failure>/`, a script holds several checks that decide apart, and a check is named `PF/misleadingName` wherever a check id stood: narrowing line, finding, `--checks`, call label and report. The 6 slots stand as keys with the value null and an interface in the engine.

**Files.**

- plugins/laminar/skills/abstraction-review/scripts/checks/CheckFolder.mjs
- plugins/laminar/skills/abstraction-review/scripts/ask/StageCalls.mjs and ProjectNarrowings.mjs
- plugins/laminar/skills/abstraction-review/scripts/results/ and render/
- plugins/laminar/skills/abstraction-review/scripts/cli/ where `--checks` and `--only` are read

**Depends on:** 15.1. **May run beside:** 15.8, 10.50, 10.51, 15.19.

## Requirements

- **E09-REQ-65 — 1 script for each failure:** Each of the failures Prediction Failure, Unnamed Part Failure and Incomplete Mental Model shall have 1 script, `PF.mjs`, `UP.mjs` and `IM.mjs`, that holds its checks with their questions, their order, their conditions and the functions that decide, and the scripts and the agent files shall stand in folders of the group and of the failure (D524 b, d).
- **E09-REQ-66 — Checks decide apart:** IF a question of 1 check of a script has no answer, THEN every other check of that script shall keep its result (D524 b).
- **E15-REQ-02 — A check is named:** A narrowing line of a project, a finding, `--checks` and the label of a call shall name a check by the marker of the failure and the name of the check, as `PF/misleadingName` (D524 n).
- **E09-REQ-69 — 6 slots:** The engine shall have 6 slots for further model calls, which are prepare, refute, verify and own section of the report in the script of the run, and search and decide in the script of a failure, and all 6 shall be empty, as keys with the value null and an interface in the engine, until the first is filled (D524 g).
- **E09-REQ-83 — Empty slots make no call:** WHILE a slot is empty, a run shall make no further call, and no story of this initiative shall fill one (D524 g).
- **E09-REQ-84 — The code review against the slots:** The table of the architecture that gives each agent of the present code review its place in the engine shall fit the 6 slots, and each place that is missing shall be named there.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-65, E09-REQ-66 | A failure script with 2 checks, 1 question of 1 check with no answer | The other check keeps its result | Run by hand on a scratch folder |
| E15-REQ-02 | `- Narrows: PF/misleadingName leaves out ...`, and an old id `PF1` | The line narrows; the old id stops with a message that names the new form | Run by hand |
| E09-REQ-69, E09-REQ-83 | The script of each failure and of the run | Each slot is a key with the value null, the engine holds its interface, and a run makes no further call | Read and script test |
| E09-REQ-84 | The table of the agents of the code review against the 6 slots | Each agent has a place or a named gap; a gap is reported to the architect | Read |

Verify: The loader reads a failure script with 2 checks, and a narrowing line and a finding name a check as PF/misleadingName.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 2 and 5; _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 1 and 10
- source — docs/records/decisions.md, D524

## Notes

- The loader also takes the markers FF, LD and LI of the checks of stories 15.11 to 15.13.
- Decision: 2026-12-25 — D524 (n) settles the form of a check name, so the open point 1 of the flows is closed.
- The keys and the version number of `findings.json` follow the architecture, part 2. The hook text in `reference.md` reads `findings.json`, and story 15.9 reads it again.
- The old check files stop loading until stories 15.4, 15.6 and 15.7 write the new scripts.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-30 — Done: the loader reads scripts with 2 checks and the narrowing and the findings name a check as `PF/misleadingName` (`.claude/skills/run-checklist/tests/abstraction-review/check-folder.test.mjs`, `.claude/skills/run-checklist/tests/abstraction-review/narrowed-review-by-failure.test.mjs`); `node --test` on `.claude/skills/run-checklist/tests/abstraction-review` and `.claude/skills/run-checklist/tests/rules` gives 2339 pass, 0 fail.
