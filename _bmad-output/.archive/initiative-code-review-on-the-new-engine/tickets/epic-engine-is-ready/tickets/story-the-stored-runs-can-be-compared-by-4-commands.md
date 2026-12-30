---
id: 5
type: story
title: "The stored runs can be compared by 4 commands"
parent: epic-engine-is-ready
invariants: [INV-1, INV-2, INV-5]
after: []
refined: false
hitl: false
risk: high
---

# The stored runs can be compared by 4 commands

## Description

Every later story proves its change on stored runs with no model call. So the comparisons and the kept runs come first. The merge of today writes 49 files more than the stored runs hold, so the story also writes a new baseline. A baseline is the output that the code before the first change writes.

## Requirements

- **REQ-01 — Runs kept:** WHEN the story starts, the builder shall keep the stored suite of 476 cases with its transcripts, the 12 final document runs and the 308 stored code runs of the engine in a folder that no cleanup empties.
- **REQ-02 — Prepare:** The first command shall compare the files for the judges, the screen files, the I/O summaries and the cost plans of the 476 cases.
- **REQ-03 — I/O messages:** The second command shall compare the 14 messages of the I/O rule screen and of the judge of I/O paths.
- **REQ-04 — Merge and render:** The third command shall compare the output of the merge and the report on the 476 stored returns with the new baseline.
- **REQ-05 — Engine:** The fourth command shall compare the calls and the reports of the new engine for the 12 document runs and the 308 code runs.
- **REQ-06 — Content:** WHEN a message names a file, the command shall compare the content of that file and not only its path.
- **REQ-07 — New baseline:** The builder shall write the baseline of the merge and the report with the code before the first change, and shall list each file that differs from the stored runs.
- **REQ-08 — No stored run:** The builder shall write a baseline of the review of a shape model, of the review of a document and of the prepare step from the fixtures, because no stored run holds them.
- **REQ-09 — A difference is found:** IF 1 compared file differs, THEN the command shall name the file and end with an error.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-5` (No client words)
- Must not change: any script of the code review or of the new engine.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The kept folder | All 3 sets are there, with their counts | Read of the counts |
| REQ-02 to REQ-06 | The code before the first change | Each of the 4 commands ends with 0 differences | The 4 commands, at no model cost |
| REQ-07, REQ-08 | The baselines | They are there, with the list of the 49 files more and the 18 merge files that differ | Read |
| REQ-09 | 1 file changed by hand in a copy | The command names it and ends with an error | Script tests, at no model cost |

Verify: Done when each of the 4 commands ends with 0 differences on the code before the first change, and each names a file that was changed by hand in a copy.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- source — docs/records/decisions.md, D524 (yy)

## Notes

- The prepare step from the fixtures makes worktrees of git, so the main session runs it and no subagent does.
- Decision: 2026-12-27 — this story waits for no other story, because it only reads the code of today.
- Built on 2026-12-27 in commit 7f60f00b. The commands and their arguments stand in `.claude/skills/run-eval/references/stored-run-comparisons.md`.
- REQ-01: the kept folder holds 476 cases with their transcripts, 12 document runs and 308 code runs, counted on 2026-12-27.
- REQ-02 to REQ-06: the 4 commands end with 0 differences to the baseline: 476 cases for prepare, 7 runs with 14 I/O messages, 476 cases for merge and render, 12 document runs and 308 code runs. This run of 2026-12-27 read the scripts while the folder of story 1.6 was on its way to its new place.
- REQ-07: the baseline of merge and render is there, with the list of the files that differ from the stored runs: 124 files in 18 cases. Among them are the 49 files more, 29 for the refuter and 20 for the verifier, and 18 merge files. An earlier trial counted 23 evidence reports that differ. The command compares these reports too, and its list holds none.
- REQ-08: the baselines of the shape review, of the document review and of the prepare step from the fixtures are there. The session that ran the prepare step reports 476 cases with the same result in 2 runs, and again after the move of the folder in commit 7e2c4bdc.
- REQ-09: 4 script tests, 1 for each command, change 1 letter in a copy, and the command names the judge file, the message, the report or the call.
- Review: the decider changed 1 letter in a call and 1 in a report, and the command named exactly these 2 files.
