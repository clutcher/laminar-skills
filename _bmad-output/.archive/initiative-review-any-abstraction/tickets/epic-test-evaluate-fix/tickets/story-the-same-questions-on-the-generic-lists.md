---
id: 42
type: story
title: "The same questions on the generic lists"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-52, E09-REQ-55, E09-REQ-71, E09-REQ-81]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [53, 50]
refined: false
hitl: true
risk: high
---

# The same questions on the generic lists

## Description

It is known whether the questions that hold on code find a part with no name in a list from daily life too, with no change of their words.

This is the stage between code and documents (D521 m). The cases are those of story 10.50. A generic list has no scale, so only the generic questions run on it.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-52 — The verdict before the wording:** WHEN a run gives a `fail` result on a line that calls an abstraction simple, no question, check file or setup shall change because of that line before its verdict; the session rules the verdict with an independent critic, a verdict that asks a rule narrower than the book goes to the book's author, and where the verdict is failure, the line becomes an expected line and the results are graded again at no model cost (D521 e).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-81 — Same words on generic lists:** WHEN the generic lists are asked, the questions shall run with no change of their words, and the failing lists found and the clean lists reported shall be counted apart from those of the code cases (D521 m).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: the words of a question for a generic list. A miss goes back to a new round of the skill `improve-question`, and the code cases are then asked again.
- No paid run on a document starts before this stage is read (D521 m).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-81 | 3 runs on all generic lists | Found and wrong lists of each run, apart from the numbers on code | Grade, output read |
| E09-REQ-55 | The report | The wrong findings stand apart and first | Read |

Verify: Done when 3 runs stand with estimate, go and measured cost, the numbers stand beside those of the code cases, and the maintainer has ruled that the documents come next.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1, 2 and 7: the noise, the exact texts, and that nothing is measured on generic lists yet
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this story follows story 15.4 and does not wait for the closed run (story 10.40), which comes after it.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- The script of story 15.19 that checks the transcripts does not stand yet. Until it does, the session reads by hand that each run started with no conversation behind it (E09-REQ-48).
- Open question: the bar of this stage in numbers (OQ-23 of the PRD).
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
