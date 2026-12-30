---
type: epic
title: "Release 0.80.0 fixes the design-skill faults of the compare runs"
parent: initiative-one-shot
sources: [docs/records/decisions.md]
refined: false
status: done
---

# Release 0.80.0 fixes the design-skill faults of the compare runs

## Description

The design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and, after the first fix cycle of the db-scheduler case on 0.80.0 failed its bar (story 2.22, the record of that run), the changes it showed are made, their new eval cases and the full eval suite are stable, and the second fix cycle of the db-scheduler case, proven before any push, is clearly better than compare-10 item by item (story 2.50). The jobrunr fix cycle moved to release 0.81.

## Outcome

The design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and, after the first fix cycle of the db-scheduler case on 0.80.0 failed its bar (story 2.22, the record of that run), the changes it showed are made, their new eval cases and the full eval suite are stable, and the second fix cycle of the db-scheduler case, proven before any push, is clearly better than compare-10 item by item (story 2.50). The jobrunr fix cycle moved to release 0.81.

## Done when

- Every ticket of this epic is done or dropped, and the design-skill and checking-stage faults found on the reference case are fixed and released as 0.80.0 with an attributed release suite, and the second fix cycle of the db-scheduler case on the fixed 0.80.0 (story 2.50) is clearly better than compare-10 item by item before any push; story 2.22 stays as the record of the failed first run, and the maintainer closes or drops it.

## Boundaries

- Non-goal: the triage of each ticket; every ticket here stays `refined: false` until the triage refines it.

## References

- source — docs/records/decisions.md
- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md

## Notes

- Decision: 2026-12-12 — the jobrunr fix cycle moves to release 0.81 (epic-release-0-81), by the ruling of the maintainer (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 34); story 2.22 runs the db-scheduler fix cycle only.
- Decision: 2026-12-12 — stories 2.25 to 2.28 (the settled-form check on a test fake, the self-check that did not run, the resume of a half-done plan, the fix-cycle harness) run before story 2.22, from the T1 tier of the audit (.workspace/reports/2026-12-12-audit-merged.md); story 2.29 pushes the branch and opens the pull request after 2.8, 2.22 and 2.24, and story 2.9 closes at the version commit.
- Decision: 2026-12-16 — the maintainer ruled that stories 2.31 to 2.34 belong to release 0.80.0 while its work is still open, and not to a later release; the review of low-level code rules stays in the backlog (backlog 177). Stories 2.32 and 2.34 change shipped files, so story 2.29 waits on them; story 2.33 is a spike that waits on a person, so it blocks no story and comes before any fix it leads to.
- Decision: 2026-12-16 — the first fix cycle on 0.80.0 (story 2.22, compare-11) failed its bar, so the order of the remaining work is: all change stories at once, with their new eval cases written in parallel (stories 2.35 to 2.47, with 2.32 and 2.34, and 2.31 before the A/B of 2.32 is read); then the new eval cases until they are stable (story 2.48); then the full eval suite until it is stable (story 2.49); then the db-scheduler run again (story 2.50), which waits on the maintainer seeing the suite result; then story 2.29 pushes. Story 2.22 stays as the record of the failed run, in the state blocked, because its Verify line is not met. Story 2.33 blocks nothing; intermediate releases such as 0.79.3 are an open idea after the first full suite run. The commit of a gated file waits for the memory fix of the branch check-reads-one-file-at-a-time, and the rules check and the checklist are not run before it.
- Decision: 2026-12-16 — the epic takes backlog 72, 74, 76 and 172 to 176 as stories 2.40, 2.41, 2.42 and 2.35 to 2.39 (story 2.38 is a measure only, with no rule); where a ticket waited on a trigger or a ruling, the failed run is the trigger and the go of 2026-12-16 the ruling. Backlog 63 and backlog 148 stay in the backlog with their other rules; their 3 rules and their rule of 1 owner over an existing split owner are stories 2.43 and 2.44.
- Decision: 2026-12-16 — story 2.51 (a domain type holds only its direct parts, and its name predicts each of them) joins the change stories, split from story 2.32 because the writer text of 2.32 showed no effect on the carrier case; story 2.48 waits on it, so the change stories are 2.35 to 2.47 and 2.51, with 2.32 and 2.34.
- Decision: 2026-12-30 — closed on the word of the maintainer: every ticket is done, and 0.80.0 and 3 later releases are out. D482 released it without the better second cycle of the db-scheduler case that *Done when* asks for, so that condition falls away.
