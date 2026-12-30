---
id: 26
type: story
title: "The results step and its script checks"
parent: epic-thin-slice
covers: [E01-REQ-11, E01-REQ-12, E01-REQ-36, E01-REQ-37, E01-REQ-38]
okrs: []
invariants: [INV-4, INV-5, INV-6]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [25]
refined: true
hitl: false
risk: high
---

# The results step and its script checks

## Description

Step 8 of the order of work: the results step reads the returns of 1 judge plan, checks each answer by script, never judges, and writes `results.json` with every answer, pass included, for a later fix step, with the lists `unsent` and `dropped`.

## Requirements

- **E01-REQ-11 — Place checks of a result:** IF the quoted text of a fail result does not stand in the source at its place, or its place lies outside the line ranges the message printed, THEN the results step shall drop the result with its reason.
- **E01-REQ-12 — No fix in a why:** IF the why of a result holds more than 25 words, a name that the message does not hold or a fix word of the closed list, THEN the results step shall drop the result with its reason.
- **E01-REQ-36 — Answer checks:** The results step shall refuse a return whose key is outside the output form of its check, whose result disagrees with its evidence by the rule of its check, or whose evidence names an id that the message did not print, and shall list each drop with its reason.
- **E01-REQ-37 — Results file:** The results file shall hold 1 judge result for every pair the plan sent and the checks kept, pass and fail, with the evidence slots, the message hash and the judge hash, model and effort, beside the lists `unsent` and `dropped`, and the step shall stop where the plan fingerprint differs.
- **E01-REQ-38 — Decided findings:** A fail result that matches an entry of the file of decided findings by check id, abstraction id and scope shall stand in its own section of the report and of the findings file, never dropped and never lowered (D465).

## Invariants & Boundaries

- Binding invariants: `INV-4`, `INV-5`, `INV-6`
- Must not change: the merge of the code review.
- Fixed by a ruling: no refuter and no verifier, so the script checks are the only filter and each counts what it drops (AD-11, D501); a result has no field for a fix (D427, D431); decided findings stay never dropped (D465).
- Fixed by the architecture: the checks 1 to 6 of AD-11 in order; `results/AnswerChecks.mjs` is new; `PlaceChecks`, `SourceTexts`, `DecidedFindings` and `JudgeReturnFiles` are kept and moved; `PossibleFindings` becomes `JudgeAnswers`; `MergePossibleFindings` and `MergeStop` become `JudgeResults` and `ResultsStop`; a test per drop reason on fixture returns.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-36 | A fixture return per drop reason | Each is dropped with its reason | Read of the tests |
| E01-REQ-11 | A fail whose quote is not at its place | It is dropped with its reason | Read of the tests |
| E01-REQ-12 | A why with 26 words, with a name not in the message and with a fix word | Each is dropped with its reason | Read of the tests |
| E01-REQ-37 | A run of fixtures | `results.json` holds the pass and the fail results, the hashes, `unsent` and `dropped` | Read of the tests |
| E01-REQ-38 | A fail that matches a decided finding | It stands in its own section and is never dropped | Read of the tests |

Verify: Read the scripts and tests against AD-11, AD-12, AD-23 and the section The return of 1 judge call; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, AD-12, AD-23
- source — docs/records/decisions.md, D427, D431, D465, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests, fake run), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - CHECK: declarationHash and bodyHash against the commit gate's hash; fixture lineCount 127 against the 40-line document; the JUDGE_PLAN_FILE import pulls CoverageReport
  - LaterCommands merge to results, CommandArguments and CommandRunner (6.4)
  - render ReviewResult, SettledFindings, ReportText (7.27)
  - project-narrowing-plan.test and gardenShopFixture (7.28)
  - reference.md and SKILL.md merge text (6.5)
  - vocabulary rows: results folder, ResultsStop, DropReason, dropped return, missing, decidedFindings, judge of the result
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.8 of epic step-engine replaces the results step and its script checks. The text above stays as the record of what was written.
- 2026-12-30 — Open: the tests pass and the full checklist ran clean on the released content of 0.80.3, but no line records the read that the Verify line names.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read that the Verify line names.
