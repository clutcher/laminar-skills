---
id: 20
type: story
title: "A script writes review.md of the new engine and compares the 2 engines"
parent: epic-settled-engine
covers: [E15-REQ-18]
okrs: []
invariants: [INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# A script writes review.md of the new engine and compares the 2 engines

## Description

The grader of the code review reads the results of the new engine, and 1 command prints both engines side by side on the failures that both check: findings found, missed and wrong, cost and time. It also names each failure that the new engine does not check, so a missing check never counts as a clean line.

**Files.**

- .claude/skills/run-eval/scripts/: a new script that writes review.md from results.json, and a new script that compares the 2 engines

**Depends on:** 15.2. **May run beside:** 15.3 to 15.19.

## Requirements

- **E15-REQ-18 — 2 engines side by side:** A script shall write the results of the new engine as a `review.md` that the grader of the code review reads, and 1 command shall print findings, cost and time of both engines on the failures that both check and name each failure that the new engine does not check (D524 i).

## Invariants & Boundaries

- Binding invariants: `INV-10`
- Must not change: No eval line, grader or judge of the code review changes (INV-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-18 | Stored results of the new engine on a code case | A review.md that `grade.mjs` reads, with the paths of the repository and not of the copies in the run folder | Run by hand |
| E15-REQ-18 | Stored results of both engines | Findings, cost and time of both, and the list of failures left out | Run by hand |

Verify: On stored results of both engines the command prints the 3 comparisons and names each failure that the new engine does not check.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 10
- source — docs/records/decisions.md, D524

## Notes

- The 7 cases on Leaked Details about a core operation and a rebuilt value count as not checked, never as passed.
- The story 10.45 of phase 2 runs the suite and calls these scripts.
- Open question: whether the lines on an incomplete mental model are compared, because the reading of code gives no decisions and writers, so its checks match nothing there.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-26: `write-engine-review.mjs` and `compare-engines.mjs` are written. They ran on no stored result of the new engine, because the old results have version 3; that run moved to phase 2, story 10.31.
- 2026-12-26: story 10.45 is dropped (D524 t). Release 1 uses these scripts for the rough comparison with stored results, and the full run of both engines is backlog 209.
- 2026-12-30 — Open: `.claude/skills/run-eval/tests/compare-engines.test.mjs` passes on made results, but no line records the command on stored results of the 2 real engines.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the run of the command on stored results of the 2 engines.
