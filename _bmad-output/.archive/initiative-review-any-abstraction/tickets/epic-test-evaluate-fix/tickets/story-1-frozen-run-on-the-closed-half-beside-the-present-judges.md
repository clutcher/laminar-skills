---
id: 40
type: story
title: "1 frozen run on the closed half beside the present judges"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-18, E09-REQ-55, E09-REQ-71, E09-REQ-78, E09-REQ-79]
okrs: []
invariants: [INV-10, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["15.16", 17, 42, 46, 31, 52]
refined: false
hitl: true
risk: high
---

# 1 frozen run on the closed half beside the present judges

## Description

It is known how the new questions do on code cases that shaped none of them, beside the present judges of the code review.

The closed half is the part of the code cases that was kept back from the work on the questions. It can answer once, because afterwards it is known. So the form and the border are written down first, and the report prints counts only.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-18 — Held-out part:** The graded runs shall read the held-out part of the eval documents, and no tuning shall read it.
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-78 — Frozen before the closed half:** Before the closed half is opened, the hash of each script and each agent file of the form and the border that decides the result shall be written down, and IF a text changes after that, THEN the run shall not start.
- **E09-REQ-79 — 1 run on the closed half:** WHEN the form is frozen, it shall run once on the closed half of the code cases beside the present judges of the code review with the same grader, and the report shall print counts and no text of a line.

## Invariants & Boundaries

- Binding invariants: `INV-10`, `INV-12`
- Must not change: a question, a script or a line after the hash is written.
- Only this run opens the closed half, and nobody who writes questions reads its lines.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-78 | The form before the run | 1 file with the hashes, the date and the border | Read, dated before the run |
| E09-REQ-79 | 1 run of the new questions and the results of the present judges on the same cases | Found, missed and wrong counts of both sides, with price and time | The same grader for both, output read |
| E09-REQ-18 | The printed report | Counts and no text of a line | Read |

Verify: Done when the hash file is older than the run, the run stands with estimate, go and measured cost, the counts of both sides stand side by side, and the maintainer has ruled how the work goes on.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1, 5, 6, 9 and 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1 and 3: the yardstick with its limits, the noise, and the counts of the present judges on this half
- source — docs/records/decisions.md, D521, D524

## Notes

- Decision: 2026-12-25 — this run comes after the generic lists (story 10.42), so its 1 opening is not spent on a form that the lists still change. No story on documents waits for it.
- Paid run: on the go of the person who runs the session, with its estimate before and its measured cost after (INV-12).
- The script of story 15.19 that checks the transcripts does not stand yet. Until it does, the session reads by hand that each run started with no conversation behind it (E09-REQ-48).
- Open question: the goal (OQ-23 of the PRD). It is ruled when the numbers of the real skill stand, and this run gives them. The border of the comparison is written before the run and is no goal of the release.
- This comparison replaces no judge of the code review. Backlog 209 holds that question (INV-10).
- After this run, the 2 local files on the ideas and on the conclusions are brought up to date once, because the documentation comes after all tests.
- Open question: whether the track of the code review hears what the new questions showed. A person decides it after this run.
- Decision: 2026-12-25 — the form that is frozen is the engine of epic settled-engine, so the hash covers PF.mjs and UP.mjs and their agent files.
- 2026-12-26: the closed half runs once, and it also asks the list of the cart and the voucher (E09-REQ-54). Whether this run stays before the alpha (D524 i) is open.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-26: it stays in release 1 as 1 run at the end (D524 t).
- 2026-12-30 — Dropped: moved to epic-judges-become-small-questions/story 8.5, by D526 (a).
