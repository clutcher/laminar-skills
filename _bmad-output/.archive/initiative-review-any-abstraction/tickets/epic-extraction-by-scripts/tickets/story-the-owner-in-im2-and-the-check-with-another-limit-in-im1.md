---
id: 6
type: story
title: "The owner in IM2 and the check with another limit in IM1"
parent: epic-extraction-by-scripts
covers: [E14-REQ-24, E14-REQ-25, E14-REQ-26, E14-REQ-27]
okrs: []
invariants: [INV-4, INV-6, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1, "13.17"]
refined: true
hitl: false
risk: high
---

# The owner in IM2 and the check with another limit in IM1

## Description

Story 14.6 of the extraction by scripts and small questions (D523). `R/` stands for `plugins/laminar/skills/abstraction-review/`, `D/` for `R/scripts/extract/document/`, and `T/` for `.claude/skills/run-checklist/tests/abstraction-review/`. The design stands in the architecture, section The extraction by scripts and small questions, whose section numbers this story names.

## Files

- R/analyse-abstractions/incomplete-mental-model/IM1.mjs, R/analyse-abstractions/incomplete-mental-model/IM2.mjs
- R/scripts/ask/AbstractionFields.mjs, StageCalls.mjs
- R/scripts/checks/CheckFolder.mjs

## Requirements

- **E14-REQ-24 — Owners and writers:** `AbstractionFields` shall give `owners`, `isTheOwner` on a writer, the calls to an owner in `asks` and `possiblePairs`, which no step may see, by section 6.6 of the architecture.
- **E14-REQ-25 — IM2 with an owner:** IM2 shall decide by the table of section 6.6, *No 1 abstraction owns the change* stands only in `findSeveralOwners`, and no finding says that nobody owns a change where the text names an owner (D523 f).
- **E14-REQ-26 — Possible pair:** WHERE a finding of IM1 or IM2 stands only while a possible pair is 2 things, it shall become a question to the writer (section 6.3).
- **E14-REQ-27 — Check with another limit:** IM1 shall get `checkingTexts`, `needs` `{ decision: 1 }`, the step `whichTestsContradictIt` beside `whereElseItIsDecided` and the decision of section 6.7; a checking sentence never enters `otherDecisions`, `step.when` gets the fields as its second argument, and an equal check gives nothing.

## Tests to write

- T/checks.test.mjs: each row of the table of section 6.6; for section 6.7 an equal check, a differing check, no check, and a differing check beside 2 deciders
- T/abstraction-fields.test.mjs, stage-calls.test.mjs, check-folder.test.mjs

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-6`, `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D523, and D519 for the agent of each question; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Check Method |
| --- | --- |
| E14-REQ-24 | Read against the files; the tests run in story 10.1 |
| E14-REQ-25 | Read against the files; the tests run in story 10.1 |
| E14-REQ-26 | Read against the files; the tests run in story 10.1 |
| E14-REQ-27 | Read against the files; the tests run in story 10.1 |

Verify: Done when the fields, the 2 decisions and the step stand written with their tests and are read against sections 6.3, 6.6 and 6.7.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-by-scripts/epic-extraction-by-scripts.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The extraction by scripts and small questions
- source — docs/records/decisions.md, D495, D519, D523

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- The builder loads `laminar:code-style` before it writes code.
- Decision: 2026-12-24 — a checking sentence reaches IM1 by a question of its own, so the measured wording of `where-else-it-is-decided` stays; this story and the generator work of epic step-engine both change `StageCalls.mjs`, so it starts after story 13.17. 1 stated owner with only 1 other writer gives no result in phase 1 and stands in the backlog.
- Decision: 2026-12-24 — D522 rules that 1 stated owner with only 1 other writer that changes the data itself is a finding. Backlog 205 builds it, and section 6.6 of the architecture holds the changed steps.
- 2026-12-24 — written in phase 1 (D495, D523), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Commit: e8179847.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- 2026-12-30 — stays open: the graded runs of epic test-evaluate-fix are not clean (release 0.80.3: 75 of 113 planted failures kept in 1 run, local, not published), and the read of its requirements against the files has no record. The unit tests pass.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and the read of its requirements against the files.
