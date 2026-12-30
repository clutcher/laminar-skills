---
id: 267
type: story
title: "2 generic questions that no test has asked"
parent: backlog
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-55, E09-REQ-71, E09-REQ-75]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: false
hitl: true
risk: medium
---

# 2 generic questions that no test has asked

## Description

It is known whether 2 more generic questions find what the chosen questions miss: does a value describe the thing itself or another thing, and which 1 choice do the entries of a list make.

Each question is asked alone first, by the skill `improve-question`, and then beside the chosen setup. The trial runs on a frozen copy of the plugin, so the change of the structure can go on beside it.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-75 — 2 untested generic questions:** The questions whether a value describes the thing itself or another thing, and which 1 choice the entries of a list make, shall each be measured with 3 runs on the known lists beside the chosen setup, and the record shall say of each whether it stays, leaves or gets another form.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: a file under `plugins/laminar/`; the setups of the trial stand in their own folder.
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-75 | Each question on the known lists, 3 runs, alone and beside the chosen setup | Found and wrong lists of each, and the lists that only this question finds | Grade of the code cases, output read |
| E09-REQ-55 | The report | The wrong findings stand apart and first | Read |

Verify: Done when both questions have their 3 runs with estimate, go and measured cost, and a line in the decisions record says of each whether it stays, leaves or gets another form.

## References

- parent — _bmad-output/backlog/backlog.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2 and 4: the questions that were asked, and which ones fell
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this story blocks nothing: neither story 15.4 nor the release (story 10.12) waits for it.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- The script of story 15.19 that checks the transcripts does not stand yet. Until it does, the session reads by hand that each run started with no conversation behind it (E09-REQ-48).
- The Decision of D520 already compares entries by the 1 choice that their enclosing abstraction makes, and D521 (f) set the first question of that kind aside. Read what was measured then before a new wording is written.
- Each question names the book sentence that it rests on, or says that it is the review's own (INV-7).
- 2026-12-26: waits until a miss of a measure asks for this question.
- 2026-12-30 — moved from epic-test-evaluate-fix 37 by D526 (a), and its older waits are removed: it waits until a trial or a judge misses what these questions could find (stories 8.5 and 8.12).
