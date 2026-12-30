---
id: 31
type: story
title: "The flow of UP is measured and tuned as a whole"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-52, E09-REQ-54, E09-REQ-55, E09-REQ-64, E09-REQ-71, E09-REQ-91, E09-REQ-96, E09-REQ-106, E09-REQ-92]
okrs: []
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md]
after: [22, 54, 57, 58, 59]
refined: true
hitl: true
risk: high
---

# The flow of UP is measured and tuned as a whole

## Description

It is known what the flow of the unnamed part failure reports, and which order, exits and joins of its answers it keeps. All questions of the failure are asked on every list, each answer is stored, and the flow is tuned as a whole (D524 v). The exact measure stands in the flow document (_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 17); where a requirement or a note below says UP1 alone or classes only, that document holds.

**Files.** No file of the plugin changes; the results and the copy of the prompts stand with the stored runs under .workspace/.

**Depends on:** 10.22, 10.54, 10.57, 10.58 and 10.59. **May run beside:** no other paid run.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-52 — The verdict before the wording:** WHEN a run gives a `fail` result on a line that calls an abstraction simple, no question, check file or setup shall change because of that line before its verdict; the session rules the verdict with an independent critic, a verdict that asks a rule narrower than the book goes to the book's author, and where the verdict is failure, the line becomes an expected line and the results are graded again at no model cost (D521 e).
- **E09-REQ-54 — Lists of the maintainer:** The measure of E09-REQ-64 shall also ask the lists that the maintainer chose, next to clean lists, and each has the verdict of the maintainer (D521 p). The 2 that stay here are a patient and a ward beside a service, and an order line beside its order with other parts in the folder, which is clean where the enclosing name says the kind of its members, such as `models/` (D521 c). The list of the cart and the voucher beside a checkout service is a case of the closed half, so it stays out of this measure and is asked in the frozen run of the closed half. The test shall state the enclosing name of each list, and the estimate shall count these lists.
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-64 — The flow of UP as a whole, on Haiku:** WHEN the unnamed part failure is first measured, all questions of UP and U20 shall be asked on Haiku on each of the 120 lists of folders, classes and methods of the open code cases, with no exit and no condition, after a smoke, in 3 runs of the present texts against 3 runs of the corrected texts, each answer stored, and the joins that are compared, at most 5, shall be written down before the first answer (D524 v).
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-91 — The flow of UP first:** The first measure of phase 2 on a question shall be the measure of E09-REQ-64, and UP1 alone on classes shall get no run of its own, because that measure holds its lists.
- **E09-REQ-96 — First real run:** WHEN the first paid run of the new engine is graded, the grade shall print a void run as void in place of a score, and `write-engine-review.mjs` and `compare-engines.mjs` shall run on its stored result.
- **E09-REQ-106 — 1 spending limit:** All paid runs of release 1 shall stay within 1 limit of $25, of which the $5 of the code measures is a part; each run shall state its estimate before and its measured cost after, the epic shall hold the running sum, and a run that would pass the limit shall stop for the maintainer.
- **E09-REQ-92 — Every kind of list:** The flow of the unnamed part failure shall be measured on every kind of list that it runs on, step by step, and each pair of a question and a kind of list that no run has asked shall be asked before the release.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not change: a question or a list between the runs of 1 table.
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-64, E09-REQ-91 | The smoke, then 3 runs of the present and 3 of the corrected texts on 120 lists | Every answer stored; each join fixed before is counted on the stored answers, folders, classes and methods apart | As _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 17 |
| E09-REQ-92 | Each pair of a UP question and a kind of list | Every pair was asked | Stored answers, read |
| E09-REQ-54 | The 2 lists of the maintainer next to clean lists; the cart and voucher list is of the closed half and stays out | Each line stands with the verdict of D521 (p), and its result on a line of its own | Read |
| E09-REQ-52 | A finding on a clean line | The verdict of the maintainer stands before any change of a wording | Read of the record |
| E09-REQ-96 | The stored result of the first run | The grade prints a void run as void, and `write-engine-review.mjs` and `compare-engines.mjs` read the result | Run by hand, output read |

Verify: Done when the runs stand with estimate and measured cost, the joins fixed before are counted on the stored answers, 1 command repeats the grade, and a flow is chosen and recorded as a ruling.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, sections 4 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1, 3 and 6
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this story was *Haiku beside Sonnet on the 85 known lists of the code cases*. The measure is on Haiku only now. The first numbers of the setups on both models stand in the evidence, section 6, and E09-REQ-85 moved to story 15.4.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- Open question: what happens with the line of the eval field-prefixes-name-missing-parts. Its class has only private fields and no public method, and by D521 (z) no list holds a private field.
- Open question: the goal of the release (OQ-23 of the PRD), so the table is read against no ruled number.
- 2026-12-26: this is the first real run of the new engine, so the open points of stories 15.19 and 15.20 are closed here.
- 2026-12-26: 48 lists, about $0.03 a run, $0.09 for 3 runs, at most $0.30.
- 2026-12-26: the maintainer gives a limit of $5 for the free checks, UP1 on classes, the built checks on the open code cases and their tuning. Every later paid step needs its own go. Each run still states its estimate before and its cost after.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: the measure is the first paid measure of _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, section 17: all questions of UP on 120 lists, with a smoke first and a stop at $2.50. D524 (v) takes the place of UP1 alone.
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
