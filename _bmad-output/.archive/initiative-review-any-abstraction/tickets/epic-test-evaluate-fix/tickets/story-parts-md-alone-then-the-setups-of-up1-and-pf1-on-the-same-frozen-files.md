---
id: 24
type: story
title: "The setups on a part with no name and on a misleading name, compared on the frozen documents"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-50, E09-REQ-51, E09-REQ-52, E09-REQ-55]
okrs: []
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [15, 52, "15.19"]
refined: true
hitl: true
risk: high
---

# The setups on a part with no name and on a misleading name, compared on the frozen documents

## Description

On documents, `PF/misleadingName` as shipped runs beside the same check as 1 question, on the same frozen abstractions files with the same grader. The setups are checks folders of the maintainer (`plan --checks-folder`). Before them, the question of IM2 on who changes data without its owner is asked alone. The work on the code cases, which once stood here as single steps of UP1, stands in the stories 10.30 and 10.31.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-50 — Single step first:** Before any whole paid run of the checks on an incomplete mental model on the documents, the step `whoChangesItWithoutTheOwner` of `IM/changeInSeveralPlaces` shall be asked alone by `plan --only` with `--answers`, on writers of each of its 3 answers, and the result shall be read.
- **E09-REQ-51 — Setups side by side:** Where the engine holds 2 forms of a question, the forms shall run on the same frozen abstractions files with the same grader, and the record shall name planted failures, simple forms, details, flips and dollars for each; the old questions on a part with no name left the engine and are no setup (D524 n).
- **E09-REQ-52 — The verdict before the wording:** WHEN a run gives a `fail` result on a line that calls an abstraction simple, no question, check file or setup shall change because of that line before its verdict; the session rules the verdict with an independent critic, a verdict that asks a rule narrower than the book goes to the book's author, and where the verdict is failure, the line becomes an expected line and the results are graded again at no model cost (D521 e).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Fixed by a ruling: another way to ask is another set of declarations and questions, with no change of the engine (D519).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-52 | A `fail` on a line that calls an abstraction simple | The verdict of the maintainer recorded before any change of wording | Record read |
| E09-REQ-50 | The question of IM2 alone, on writers of each of its 3 answers | Its answers are read before any whole paid run of IM2 on the documents | Read |
| E09-REQ-51 | The forms of a question that the engine holds, on 1 set of frozen files | Planted failures, simple forms, details, flips and dollars for each | Grade and flip measure, read |
| E09-REQ-48 | Each paid run | The transcript check passes | `check-run-transcripts.mjs` |
| E09-REQ-55 | Each reported result | The wrong findings on clean lists stand apart from the missed failures, and before them | Read |

Verify: Done when the answers of the IM2 question asked alone are recorded, the setups that the engine holds are read side by side with their estimate, go and measured cost, each result names the wrong findings on clean lists apart and first, and the setup of the graded runs of story 10.17 is chosen and recorded as a ruling.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1 and 4: the noise between runs, and which ways to ask were tried
- design — .workspace/reports/2026-12-24-winston-step-engine.md, sections 2, 5 and 6
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs, each on the go of the maintainer with its estimate stated before.
- A setup that wins and changes a question needs its wording-test record (E09-REQ-10).
- Decision: 2026-12-24 — the weakest UP1 line is the delivery list of the wool shop. Known gap for the maintainer: a list in which every member is a detail of a different unnamed part passes.
- Decision: 2026-12-24 — each checks folder of a setup needs its hand-written agents in `.claude/agents/` of the session folder before the session starts (E13-REQ-31, E13-REQ-35). The paid comparison of the message, the answer form and the own agent is no gate of any step; it may run beside this story as an optional measure.
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- Measured: 2026-12-25 — rounds on single questions of UP1 chose the form of D521 (f): 12, 15 and 13 of 26 planted failures in 3 runs, against 12, 11 and 10 for the form before it. Open: the lists of the maintainer (E09-REQ-54) and the setups with 1 question (E09-REQ-51) have no recorded result, and UP1 is in a round now. Source: .workspace/reports/2026-12-25-up1-round-3.md and 2026-12-25-up1-round-4.md.
- Decision: 2026-12-25 — by D521 (f) and (m) and D524 (f), the single steps of UP1 are void, the questions of UP1 are measured on the code cases first (stories 10.30 and 10.31), and the 3 lists of the maintainer (E09-REQ-54) move to story 10.31. The older notes on them are history.
- This story stays in progress, because its rounds on single questions ran. What is left waits for the documents stage.
- Decision: 2026-12-25 — D524 (n) removes the old questions of UP1 from the flow that ships. They run here only as the kept setup, beside UP.mjs on the same frozen files. The flow on documents is story 10.48.
- 2026-12-26: the arm of the old questions on a part with no name leaves, because they left the engine (D524 n). The single IM step (E09-REQ-50) runs before story 10.53, and its answers are read before any whole run of the IM checks on documents.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.10, by D526 (a).
