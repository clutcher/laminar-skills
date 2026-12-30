---
id: 46
type: story
title: "The questions on a prediction failure on the code cases"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-52, E09-REQ-55, E09-REQ-71, E09-REQ-90, E09-REQ-102, E09-REQ-105]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [31, 57, 59]
refined: false
hitl: true
risk: medium
---

# The questions on a prediction failure on the code cases

## Description

It is known what the questions on a prediction failure find and wrongly report on names in code, run through the plugin on Haiku, so a ruling can say whether they hold before the full code eval suite.

The tuning half is the part of the code cases that is open to the work on the questions. The stored results on names are the start, so no form that failed there is paid again without a new reason.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-52 — The verdict before the wording:** WHEN a run gives a `fail` result on a line that calls an abstraction simple, no question, check file or setup shall change because of that line before its verdict; the session rules the verdict with an independent critic, a verdict that asks a rule narrower than the book goes to the book's author, and where the verdict is failure, the line becomes an expected line and the results are graded again at no model cost (D521 e).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-90 — The prediction questions on code:** WHEN story 15.4 is done, the questions on a prediction failure shall run through the plugin on Haiku, 3 times, on each code case of the tuning half that holds an expected or a forbidden line on a name, and each run shall be reported alone, with the misleading names found, the clean names reported, the names whose result changes, the dollars and the seconds. The record shall then say whether these questions hold on code (D524 i).
- **E09-REQ-102 — Stored results as a rough comparison (D524 t):** The built checks shall be read beside the stored results of the present review only on the code cases that did not change since that stored version, which are 164 of its 241 cases, and the cases among them that hold a line of these checks shall be counted before the run.
- **E09-REQ-105 — Whole cases against stored reviews:** The new engine shall also be compared with the stored reviews of the present review on whole cases with unchanged input, which are 174 cases, 73 of them open, and each difference shall be read as a lead and never as a verdict.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: a question or a line between the runs of 1 table.
- The closed half stays closed; only story 10.40 opens it.
- No run is joined with another by a vote (D501).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-90 | `plan` on the cases of the tuning half with a line on a name | The names that are asked, and the names with a line that are not asked | `plan`, at no model cost |
| E09-REQ-90, runs | 3 runs on Haiku | 1 table with found, wrong and changing names, dollars and seconds of each run | Grade of the code cases, output read |
| E09-REQ-52, E09-REQ-55 | The findings on clean names | They stand first and apart, and each has its verdict before a wording changes | Read of the record |
| E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-71 | The paid runs | Go and estimate before, measured cost after, no conversation behind them, the prompts beside the results | Read |
| E09-REQ-102 | The cases unchanged since the stored version | Their number with a line of these checks stands before the run, and the 2 results are read side by side on them only | Count by script, then read |
| E09-REQ-105 | The open cases with unchanged input | Each difference is listed with how it was read: a line of the case, else a blind reader by the book | Read |

Verify: Done when the table of the 3 runs stands with estimate, go and measured cost, 1 command repeats the grade, and a line in the decisions record says whether the questions on a prediction failure hold on code.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1 and 5: the grade and the noise, the exact texts, the numbers on 34 and 99 names, and what fell
- source — docs/records/decisions.md, D521, D523, D524
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OQ-23
- source — .claude/skills/run-eval/references/abstraction-review-runs.md, how a version is frozen, run and graded on the code cases

## Notes

- Decision: 2026-12-25 — D524 (i) lets the full suite (story 10.45) run only after these questions hold, and no other story measures them on code. This story may run beside the generic lists (story 10.42), from a frozen copy of the plugin. A change of a check file or an agent file takes its turn with the stories 15.2 to 15.7, which change the same files.
- Measured: 2026-12-25 — the start, on 34 misleading and 99 clean names of the tuning half, outside the engine. A lab question named PF1, which is not the check PF1 of the plugin, with the whole source on Haiku finds 8, 5 and 5 and reports 8, 9 and 8 clean ones. The full rules of the present judges on Haiku find 18, 13 and 15 and report 4, 6 and 7. Of the 34, only 11 make a reader predict something false. Source: _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, section 5, which also names the local reports.
- For 17 of the 34 names the message of that test did not hold what makes the name wrong, such as the body of a class or a test. The free `plan` shows first which names the plugin asks at all, and a name that it does not ask is counted apart from a missed one.
- Open question: whether a larger model judges only the names that Haiku reports. The local reports name it as an option, and nothing is decided. Haiku runs first.
- Open question: which numbers mean that the questions hold on code. The maintainer rules it with the table.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- 2026-12-26: stories 10.46, 10.47 and 10.49 run all checks on the open half of the code cases as 1 joined run, with 1 estimate and 1 go.
- 2026-12-26: the maintainer gives a limit of $5 for the free checks, UP1 on classes, the built checks on the open code cases and their tuning. Every later paid step needs its own go. Each run still states its estimate before and its cost after.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: of the 73 open cases with a stored review, only the judges that the case tests were asked, 308 of 1,889, so the silence of the present engine counts only where its judge was asked. The whole-case run is asked once, for UP, after a flow is chosen (flows, section 17).
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.12, by D526 (a).
