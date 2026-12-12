---
id: 10
type: story
title: "Writer workflow: judge the last test result of a class and name a class that failed"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Writer workflow: judge the last test result of a class and name a class that failed

## Description

`withAFailedBuildOrTestStopped` of `plugins/laminar/workflows/design-writers.js` stops on any test entry that did not pass, with no notion of a later command that supersedes it, and `stopAtTheGroupOf` names the group's first class, which never failed. A group whose writer fixed 2 failed first runs and ended green was stopped as `tests-failed`. Judge the last test result of each class, and name a class that failed. Rank 1 of D407.

## Requirements

- **REQ-01 — Last result:** WHEN a class has a later test result, the workflow shall judge the class by its last test result, not an earlier failed one.
- **REQ-02 — Named class:** WHEN a class failed in its last test result, the stop shall name that class and not the first class of the group.
- **REQ-03 — Rerun sentence:** The writer text shall say how a rerun of a class supersedes its earlier result.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A stored writer return with 2 failed first runs of a class, each followed by a green run | No stop; a class whose last run failed stops and is named | Fake run at no model cost on the stored return |
| REQ-03 | The writer text with the rerun sentence, against its controls | The writer reports a superseded failure as finished | Writer A/B |

Verify: A fake run on a stored writer return stops only on a class whose last test result failed and names that class, and the writer A/B passes for the sentence on a rerun.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- Code: `withAFailedBuildOrTestStopped` and `stopAtTheGroupOf`, around lines 366 to 400 of the workflow. The check at no model cost replays a stored writer return of the run; the run data stays in the project's local notes of the reference case.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- Decision: 2026-12-12 — done in the workflow and its fake run, at no model cost. The workflow judges each test class by its last result (a result with no `class` by its command), and a stop with tests-failed names the class that failed last. Gate: the fake run holds a class that failed twice and then passed (no stop), a class whose last run failed (stop at that class) and a rerun of a command with no class; the 47 groups of the stored one-shot writer returns give the same verdict as before. REQ-03 stays open: the writer body must tell the writer to rerun the same command or to give `class`; that is an agent-body wording change that needs its own A/B, not made here.
