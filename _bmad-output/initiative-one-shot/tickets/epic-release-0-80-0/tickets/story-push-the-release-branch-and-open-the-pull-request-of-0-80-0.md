---
id: 29
type: story
title: "Push the release branch and open the pull request of 0.80.0"
parent: epic-release-0-80-0
after: [8, 24, 30]
refined: false
hitl: false
risk: low
---

# Push the release branch and open the pull request of 0.80.0

## Description

After the release suite (2.8), the audit (2.24) and the fix cycle (2.50, the second run on the fixed 0.80.0) pass on the epic branch, the branch release-0-80-0 is pushed on the yes of the person who runs the session and its pull request is opened with every commit of the epic and with the change-log entry of the consumer contract, the history rows and the release note of 0.80.0. After the merge, the deploy runs and the local test install is undone.

## Requirements

Verify: Done when the change-log entry of the consumer contract, the history rows and the release note of 0.80.0 stand in the branch, the publish check is clean, the branch is pushed on the yes of the person who runs the session, the pull request is open, and, after its merge by the code owner, the deploy (claude plugin marketplace update laminar-skills, claude plugin update laminar@laminar-skills, then a restart by the person) is done and the project-local setting that turns off the installed laminar for the test is removed.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T1-7

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T1-7; its sources: rec B (story 2.9); size S).
- Replaces the push and the pull request that story 2.9 asked for, which closed a loop: 2.8 and 2.22 wait on 2.9, and the push waits on both. The ruling of 2026-12-12 that 0.80.0 is proven before any push (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 24) holds. The memory note on the test setup is undone with this story or moved into the repository (backlog story on the memory notes).
- 2026-12-16: blocked on the decision of the maintainer after story 2.22 failed its bar (a further fix cycle or the release of the passing parts); 0.80.0 is not pushed and its pull request is not opened.
- 2026-12-16: waits on the new db-scheduler run (story 2.50) instead of story 2.22, whose run failed its bar; the change stories, stories 2.31, 2.32 and 2.34 are covered by the chain 2.50 after 2.49 after 2.48.
- 2026-12-18: the push no longer waits on the db-scheduler run (now story 6.26 of epic 0.81): the maintainer ruled that 0.80.0 is released without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix, and the release notes say that the one-shot run is the test of 0.81. The 8 local commits of the project are pushed only after 0.80.0, on the maintainer's word. This story is the last open ticket of the epic.
- 2026-12-18: the branch stands on main with the rulings in the record, the record at 99 entries; the release suite of 0.80.0 passed its bar (59 of 64 review cases, 1 newly failing case traced past the judge by an A/B, code-style pass, design 3 of 4), measured $32.04 plus $0.64; the push and the pull request wait for the yes of the maintainer. The failing review case and the design case of the suite are stories 6.29 and 6.30 of epic 0.81.
- 2026-12-30: done. In the branch: the contract row and history rows (commit 9adb2f67) and the release note of 0.80.0 (commit 73564fb7).
- 2026-12-30: done. Publish check and push: the pull request https://github.com/clutcher/laminar-skills/pull/13 records that the checklist is clean and the publish check ran; it was merged on 2026-12-18.
- 2026-12-30: done. Deploy: the installed plugin cache holds 0.80.0 and the releases after it.
- 2026-12-30: done. The test setting is gone: no settings file of this checkout or of the reference project turns the installed laminar off.
