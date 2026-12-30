---
id: 4
type: story
title: "The graded runs of the thin slice with the gate of 2 of 3"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-13, E09-REQ-14, E09-REQ-15, E09-REQ-16, E09-REQ-17, E09-REQ-18, E09-REQ-19, E09-REQ-37]
okrs: [OKR-1, OKR-2, OKR-3, OKR-6, OKR-7]
invariants: [INV-5, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: true
risk: high
---

# The graded runs of the thin slice with the gate of 2 of 3

## Description

The paid extraction of each eval document of the thin slice runs end to end through the verify stage and is graded; 3 runs are graded for the gate of 2 of 3, the held-out part is read by these runs only, and the measured cost per stage is recorded against the plan.

## Requirements

- **E09-REQ-11 (INV-12) — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 (INV-12) — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-13 (OKR-1) — Planted kept:** WHEN 3 graded runs of the eval documents finish, at least 2 shall keep the planted failures after the verify stage, at the bands 70, 85 and 95 percent of the planted failures kept (D510).
- **E09-REQ-14 (OKR-2) — Simple forms:** WHEN a graded run finishes, it shall keep 0 findings on the forms the book calls simple.
- **E09-REQ-15 (OKR-3) — Invented names:** WHEN a graded run finishes, it shall keep 0 findings on an invented name, and each kept finding shall name its section and lines.
- **E09-REQ-16 (OKR-6, OKR-7) — Cost:** WHEN a graded run finishes, its measured cost per stage, per run and per planted failure kept shall be recorded against the cost plan of that run, with every stage, and the band of the cost per run shall read the full measured cost with the verify stage in: at most $6.44, $4 and $2 (D510).
- **E09-REQ-16 (OKR-6) — Cost per planted failure kept:** The cost per planted failure kept shall be read against the baseline, which is the first graded run of the same eval documents and the same judges: at most the baseline, at least 25 percent below it and at least 50 percent below it; a run that drops a judge or a document is no gain (D510).
- **E09-REQ-17 — Verifier share:** The cost record shall hold the share of the verifier in the cost of the run on its own line, and the trial numbers shall stand only as a bound with the verify stage left out (D510).
- **E09-REQ-37 — Stop at 2 times:** IF a run passes 2 times its estimate, THEN it shall stop until the maintainer approves a new estimate, and after each graded run the measured averages shall replace the copied ones of the cost plan (D510).
- **E09-REQ-18 — Held-out part:** The graded runs shall read the held-out part of the eval documents, and no tuning shall read it.
- **E09-REQ-19 — Tuning needs new records:** IF a body changes after a graded run, THEN a new wording-test record and a new set of runs shall follow.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-13 | 3 graded runs of the eval documents | At least 2 keep the planted failures after the verify stage | Grader of story 7.15 |
| E09-REQ-14 | A graded run | 0 kept findings on the simple forms | Grader of story 7.15 |
| E09-REQ-15 | A graded run | 0 kept findings on an invented name, each with section and lines | Grader and coverage report |
| E09-REQ-16, E09-REQ-17 | The transcripts of the runs | Cost per stage, per run and per planted failure kept, and the verifier share | Cost read of the skill run-eval |
| E09-REQ-18, E09-REQ-19 | The held-out part and the bodies | Read only by the runs, and no body changed after a run | Session record |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when at least 2 of 3 graded runs keep the planted failures at the band of D510 with 0 findings on the simple forms and 0 on an invented name, each finding names its section and lines, and the cost per stage, the cost per planted failure kept against the baseline and the share of the verifier on its own line stand against the cost plan of each run.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR1, OKR-1, OKR-2, OKR-3, OKR-6, OKR-7
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section Cost model, section The thin slice E01
- source — docs/records/decisions.md, D427, D431, D467, D495, D501

## Notes

- Moved here from story 7.4 of epic E01 with E01-REQ-18 and E01-REQ-21 (D495).
- Paid runs, each under the spending limits of the person who runs the session (INV-12): the graded runs of the eval documents, about $1 each by the cost model, 1 per architect template, whose count list_templates.py gives; 2 more runs of each for the gate of 2 of 3; the held-out runs; the Opus verifier is about 13% of each run. The realistic spend is about $25 to $40.
- The bands are ruled by D510 (OQ-13) and the compare of plan with measured cost by D510 (OQ-14): the first graded run is the baseline of OKR-6; the estimate for the 6 checks on Sonnet, about $6.27 before the verify stage is read in, lands at Passable of OKR-7 (at most $6.44), while the estimate for check PF1 alone is about $2.15.
- The bodies of the judge, the extractor, the refuter and the verifier stay unchanged during a graded run; a change needs a new wording-test record and a new set of runs (E09-REQ-19).
- Dropped: 2026-12-18 — replaced by stories 10.14 to 10.18: the gate of 2 of 3 graded runs after the verify stage of D467 is void in an engine with no verify stage and with a 0-flip gate (D501, D511).
