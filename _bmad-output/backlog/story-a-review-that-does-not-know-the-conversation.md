---
id: 273
type: story
title: "A review that does not know the conversation"
parent: backlog
covers: [REQ-04, REQ-05]
after: []
refined: true
hitl: true
risk: high
---

# A review that does not know the conversation

## Description

No judge, refuter or verifier receives what the starting session discussed. A run that did is marked.

## Requirements

- **REQ-04 — No session messages:** WHERE the host can stop the copy, each judge, refuter and verifier shall receive 0 messages of the starting session.
- **REQ-05 — Visible limit:** IF the host cannot stop the copy, THEN the report shall say that the review was not independent.
- **REQ-05 — Documented way:** The README and the review skill shall say how to start an independent review.
- **REQ-04 — Marked run:** A script shall mark each run whose transcripts hold copied session messages.
- **REQ-04 — Refused run:** IF a run is marked, THEN the eval and wording-test runs shall refuse it.
- **REQ-04 — Stored agents:** The story shall record how many stored copied messages hold an expected line of a case.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-04 No session messages | The files that the Notes of story 4 name | WHERE the host can stop the copy, each judge, refuter and verifier shall receive 0 messages of the starting session. | Read of the files and the output of their checks |
| REQ-05 Visible limit | The files that the Notes of story 4 name | IF the host cannot stop the copy, THEN the report shall say that the review was not independent. | Read of the files and the output of their checks |
| REQ-05 Documented way | The files that the Notes of story 4 name | The README and the review skill shall say how to start an independent review. | Read of the files and the output of their checks |
| REQ-04 Marked run | The files that the Notes of story 4 name | A script shall mark each run whose transcripts hold copied session messages. | Read of the files and the output of their checks |
| REQ-04 Refused run | The files that the Notes of story 4 name | IF a run is marked, THEN the eval and wording-test runs shall refuse it. | Read of the files and the output of their checks |
| REQ-04 Stored agents | The files that the Notes of story 4 name | The story shall record how many stored copied messages hold an expected line of a case. | Read of the files and the output of their checks |

Verify: Done when a probe writes 1 unique marker sentence into an interactive session, starts a review and, where the host can stop the copy, counts 0 judges, refuters and verifiers that hold it; a script marks a run whose transcripts hold copied session messages, with 1 test on a run that holds them and 1 on a run that does not; eval and wording-test runs refuse a marked run; the README and the review skill say how to start an independent review; where the host cannot stop the copy, the report of a review from a session with history says that it was not independent, checked by 1 such review, and a headless start is documented; and the count of stored agents whose copied message holds an expected line of a case is recorded.

## References

- parent — _bmad-output/backlog/backlog.md
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, story 4

## Notes

- Files: README.md, plugins/laminar/skills/review/SKILL.md, a script under .claude/skills/run-eval/scripts/ with its test under .claude/skills/run-checklist/tests/, .claude/skills/test-agent-wording/SKILL.md.
- Fact: the host copies messages of the starting session into the agents of a Workflow call. In the stored transcripts of the 0.80.0 suite worktree, 327 of 1,749 agents of interactive sessions hold such messages and 0 of 836 agents of headless sessions.
- IF the host offers no way to switch the copy off, THEN users get a visible line in the report that the review was not independent, and a headless start as the documented way.
- Cost: the probe is 2 small reviews, about $2 (assumed). It also measures the git status for backlog 96.
- May ship before the folder release, within the freeze of release 0.81.
- 2026-12-30: left open. Missing: the whole story: the probe, the script that marks a run, the refusal of a marked run and the text of the README and the skill. It is not built.
- 2026-12-30 — moved from epic-belonging-with-siblings 4 by D526 (a), and its older waits are removed: it is not built, and no epic of D526 needs it.
