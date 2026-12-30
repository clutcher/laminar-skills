---
id: 12
type: story
title: "The clean checklist and the pull request of the branch"
parent: epic-test-evaluate-fix
covers: [E09-REQ-01, E09-REQ-09, E09-REQ-33, E09-REQ-38, E09-REQ-56]
okrs: []
invariants: [INV-1, INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [10, 14, 15, 16, 17, 20, 21, 22, 24, 25, 31, 40, 42, 46, 48, "epic-settled-engine", 49, 52, 53, 54, 55, 56, 57, 50, 51, 58, 59]
refined: true
hitl: true
risk: high
---

# The clean checklist and the pull request of the branch

## Description

The branch of phase 1 gets a clean checklist run and the publish check, and its pull request opens with the approving review of the code owner. Every eval case of the 2 new skills is written fresh in an invented shop and is checked by the publish check. The exception of the commit gate ends when the branch lands (D495).

## Requirements

- **E09-REQ-01 — Checklist clean:** WHEN the checklist runs on the branch, it shall report no failure, and the builder shall read its whole output.
- **E09-REQ-09 — Wording-test record:** The agent of each question, those of the text questions included, shall have a wording-test record before the branch lands.
- **E09-REQ-33 — Branch lands:** WHEN the branch is ready, a clean checklist run and the publish check shall pass, and the branch shall reach main by a pull request.
- **E09-REQ-38 — Release gate:** Release 1 shall hold each check that meets the release number of E09-REQ-104, and shall need the hook tried (D510, D524 w).
- **E09-REQ-56 — Fresh eval cases:** Every eval case of `abstraction-review` and `abstraction-guide` shall be written fresh in an invented shop, and the publish check of the skill check-before-push shall pass on it before its commit is pushed.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-01 | The final tree | A clean checklist run | Checklist, whole output read |
| E09-REQ-09 | Each agent of a question | A wording-test record | Commit gate |
| E09-REQ-33 | The branch | The publish check passes and the pull request is open | check-before-push, pull request |
| E09-REQ-56 | Every eval case of `abstraction-review` and `abstraction-guide` | Each case is written fresh in an invented shop, and the publish check passes | check-before-push |

Verify: Done when the whole output of a clean checklist run on the final tree is read, every eval case of the 2 new skills is written fresh in an invented shop, the publish check passes, OKR-1 to OKR-4 stand at passable or better, each judge kept has 0 flips (OKR-8), OKR-10 stands at passable (D510) and the hook is tried (D501, D510), each question and agent body has its wording-test record, and the pull request is open.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- source — docs/records/decisions.md, D495

## Notes

- Paid runs: none; a push runs only on the yes of the person who runs the session, and a landing on main needs the approving review of the code owner (.claude/rules/decider.md, section 3).
- Run the publish check of the skill check-before-push before the pull request opens (AGENTS.md, section Commits and pull requests).
- Every commit of the pull request lands as it stands, with no merge commit and no squash.
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Decision: 2026-12-24 — D519: a wording-test record is owed per question and agent body, and a judge here means a check.
- Decision: 2026-12-24 — D523: the records of E09-REQ-09 are those of the question agents, because no extractor body stands.
- Open question: the goal of the release (OQ-23 of the PRD). E09-REQ-38 stays as it is written until the maintainer rules it.
- Open question: the review of phase 1 by the maintainer (D495) is not recorded as done, while phase 2 runs. A person says before this story whether it still happens.
- The stories 10.37 and 10.38 are no gate of the release, so this story does not wait for them.
- The laminar review of story 10.2 is owed again for each script that the stories 15.2 to 15.7, 10.39 and 10.44 changed after it.
- Decision: 2026-12-25 — this story ends phase 2, and the approving review of the pull request is the review of the maintainer. It waits for epic settled-engine.
- 2026-12-26: the review of phase 1 by the maintainer happens at this pull request. The push and the pull request are the maintainer's.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the gates of release 1 that the branch did not show 1 by 1.
