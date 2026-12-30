---
id: 45
type: story
title: "The full code eval suite on the new engine, compared with the present one"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-55, E09-REQ-71, E09-REQ-88]
okrs: []
invariants: [INV-10, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [40, 46, "15.20", "15.21", 49, 52]
refined: false
hitl: true
risk: medium
---

# The full code eval suite on the new engine

## Description

The whole eval suite of the code review runs once on the engine of abstraction-review beside the present one, and only the failures that the new engine knows are graded, so a person sees which lines it wins and loses.

It runs near the end of the work, after the questions on a part with no name and on a prediction failure hold (D524 i). It replaces no judge of the code review.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-71 — Prompts of a measure:** WHEN a measure ends, a copy of the prompts that it ran shall stand beside its stored results (D524 a).
- **E09-REQ-88 — The 2 engines compared:** WHEN the questions on a part with no name and on a prediction failure hold, the whole eval suite of the code review shall run once on the new engine beside the present one, and the record shall hold the findings, the cost and the time of both on the failures that both check, and name each failure that the new engine does not check (D524 i).

## Invariants & Boundaries

- Binding invariants: `INV-10`, `INV-12`
- Must not change: an eval line, the grader or a judge of the code review (INV-10).
- A line of a failure that the new engine does not know counts neither as found, nor as missed, nor as clean.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-88 | The whole suite on both engines | Findings found, missed and wrong, cost and time of both on the failures that both check, and the failures left out | The scripts of story 15.20 and the same grader for both, output read |
| E09-REQ-55 | The report | The wrong findings stand apart and first | Read |
| E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-71 | The paid run | Go and estimate before, measured cost after, no conversation behind it, the prompts beside the results | Read |

Verify: Done when a comparison of both engines on the suite stands with estimate, go and measured cost, it holds findings, cost and time on the failures that both check, and it lists each failure that the new engine does not check.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, OQ-25
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 10
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1, 3 and 5: the yardstick with its limits, the joined forms, and the questions on names
- source — docs/records/decisions.md, D524

## Notes

- Decision: 2026-12-25 — D524 (i) rules that the suite runs near the end, so it is a story and no idea any more.
- Story 15.20 writes the scripts that write the results for the grader of the code review and compare both engines.
- The reading of code leaves the test code out. The lines on tests belong to failures that the new engine does not know.
- Story 10.40 shows whether the questions on a part with no name hold on code, and story 10.46 shows it for the questions on a prediction failure.
- Open question: whether the lines on an incomplete mental model are graded, because the reading of code gives no decisions and writers, so its checks match nothing there.
- Decision: 2026-12-25 — the 7 cases on Leaked Details about a core operation and a rebuilt value count as not checked in the comparison, never as passed (flows, sections 13 and 15).
- 2026-12-26: whether this comparison stays before the alpha (D524 i) is open.
- Dropped: 2026-12-26 — D524 (t) makes the full run of both engines in their last version part of release 2, so it moved to backlog 209 with E09-REQ-88. The text above stays as it was written.
