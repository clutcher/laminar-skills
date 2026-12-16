---
type: epic
title: "Release 0.80.0 fixes the design-skill faults of the compare runs"
parent: initiative-one-shot
sources: [docs/records/decisions.md]
refined: false
status: in-progress
---

# Release 0.80.0 fixes the design-skill faults of the compare runs

## Description

The design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and the fix cycle of the db-scheduler case on 0.80.0, proven before any push, is clearly better than compare-10 item by item (story 2.22). The jobrunr fix cycle moved to release 0.81.

## Outcome

The design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and the fix cycle of the db-scheduler case on 0.80.0, proven before any push, is clearly better than compare-10 item by item (story 2.22). The jobrunr fix cycle moved to release 0.81.

## Done when

- Every ticket of this epic is done or dropped, and the design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and after the release the 3 full one-shot runs of the reference case measure the goal of 0 findings in 1 pass (story 2.22).

## Boundaries

- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the triage refines it.

## References

- source — docs/records/decisions.md
- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md

## Notes

- Decision: 2026-12-12 — the jobrunr fix cycle moves to release 0.81 (epic-release-0-81), by the ruling of the maintainer (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 34); story 2.22 runs the db-scheduler fix cycle only.
- Decision: 2026-12-12 — stories 2.25 to 2.28 (the settled-form check on a test fake, the self-check that did not run, the resume of a half-done plan, the fix-cycle harness) run before story 2.22, from the T1 tier of the audit (.workspace/reports/2026-12-12-audit-merged.md); story 2.29 pushes the branch and opens the pull request after 2.8, 2.22 and 2.24, and story 2.9 closes at the version commit.
- Decision: 2026-12-16 — the maintainer ruled that stories 2.31 to 2.34 belong to release 0.80.0 while its work is still open, and not to a later release; the review of low-level code rules stays in the backlog (backlog 177). Stories 2.32 and 2.34 change shipped files, so story 2.29 waits on them; story 2.33 is a spike that waits on a person, so it blocks no story and comes before any fix it leads to.
