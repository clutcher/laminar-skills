---
id: 268
type: story
title: "Encapsulation asked directly"
parent: backlog
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-55, E09-REQ-71, E09-REQ-76]
okrs: []
invariants: [INV-7, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: false
hitl: true
risk: medium
---

# Encapsulation asked directly

## Description

It is known whether the question on encapsulation, asked directly on any abstraction, stays beside the questions of the failures.

The question has too few eval lines for a rate, so this story first writes lines for it that state a user from outside. A person gives the verdict on each new line.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-76 — Encapsulation asked directly:** The question whether a boundary hides its details shall be measured with 3 runs on code cases beside the chosen setup, a no on this principle alone shall be no finding, and the record shall say whether the question stays, leaves or gets another form (D521 k).

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-12`
- Must not change: a file under `plugins/laminar/skills/` or `plugins/laminar/agents/`; the setups of the trial stand in their own folder.
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-76 | The present lines and new ones, each with its clean twin and a stated user from outside | Found and wrong lines in each of 3 runs | Grade, output read |
| E09-REQ-76, principle alone | A list where only the principle question says no | No finding | Test of the function that decides |

Verify: Done when each new line has its verdict before the run, the question has its 3 runs with estimate, go and measured cost, and a line in the decisions record says whether it stays, leaves or gets another form.

## References

- parent — _bmad-output/backlog/backlog.md
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 2 and 4: the text and the result of the single level of abstraction (P1), and why encapsulation has no rate
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this story blocks nothing: neither story 15.4 nor the release (story 10.12) waits for it.
- Decision: 2026-12-25 — the question whether all entries stand on the same level leaves this story, because it is measured already. It works better on Sonnet than on Haiku, and not on classes. Source: local, not published, .workspace/reports/2026-12-25-principle-questions.md.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- The script of story 15.19 that checks the transcripts does not stand yet. Until it does, the session reads by hand that each run started with no conversation behind it (E09-REQ-48).
- The question whether the entries are about the same size is no clean side of the question on the same level. It does not come back.
- Backlog 191 is another question: a detail of code that is used past its entry where no module declares a boundary.
- Decision: 2026-12-25 — the new eval lines of this story are written here, because they belong to its trial and no requirement of phase 1 names them.
- 2026-12-26: waits until a miss of a measure asks for this question.
- 2026-12-30 — moved from epic-test-evaluate-fix 38 by D526 (a), and its older waits are removed: it waits until a trial or a judge misses what this question could find (stories 8.5 and 8.12).
