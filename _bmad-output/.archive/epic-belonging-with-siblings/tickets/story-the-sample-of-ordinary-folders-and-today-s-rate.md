---
id: 3
type: story
title: "The sample of ordinary folders and today's rate"
parent: epic-belonging-with-siblings
covers: [REQ-03]
after: [1]
refined: true
hitl: true
risk: medium
---

# The sample of ordinary folders and today's rate

## Description

A number shows how often today's folder judge reports ordinary code. A script picks the folders by a rule written before any call.

## Requirements

- **REQ-03 — Sample:** A script shall pick 60 folders from 12 public repositories by a rule written before any call.
- **REQ-03 — Today's rate:** Today's folder judge body shall run 3 times on each folder.
- **REQ-03 — Verdicts:** Each reported folder shall have 1 verdict: right, wrong or open.
- **REQ-03 — Record:** The story shall record the list of folders and the counts.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-03 Sample | The files that the Notes of story 3 name | A script shall pick 60 folders from 12 public repositories by a rule written before any call. | Stored run results and counts |
| REQ-03 Today's rate | The files that the Notes of story 3 name | Today's folder judge body shall run 3 times on each folder. | Stored run results and counts |
| REQ-03 Verdicts | The files that the Notes of story 3 name | Each reported folder shall have 1 verdict: right, wrong or open. | Stored run results and counts |
| REQ-03 Record | The files that the Notes of story 3 name | The story shall record the list of folders and the counts. | Stored run results and counts |

Verify: Done when 60 folders from 12 public repositories with an open licence, 3 each in Java, Kotlin, TypeScript and Python, are chosen by a script, the list with repository, commit and path is stored, today's body has run 3 times on each for 180 calls, every reported folder has 1 of 3 verdicts, right, wrong or open, at most 10 open ones go to the author, and the counts stand in the ticket.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-scope.md, section 4

## Notes

- Files: a sample script and its counts under .claude/skills/run-eval/; the cloned code stays outside every git working tree.
- 5 folders from each repository: 3 where a commit adds a file to a production folder of 8 or more files, and 2 where a commit creates a production folder of 4 or more files, newest first. No repository teaches a layout or uses this plugin.
- The prepare step of the review builds each input from the real commit at no model cost.
- A folder counts as reported where 2 or 3 of 3 calls report it at moderate or high confidence; low confidence is counted beside it.
- An Opus agent that does not know which text reported a folder gives the verdicts.
- Cost: 180 calls, $2.70, and the go of the person who runs the session.
- Depends on story 1 for the verdicts only, so it can run beside story 2.
- Run every measurement call from a headless session, which copies no session message into the agents.
- Handoff: story 10 needs a verdict for the ordinary folders that today's judge does not report too, a real problem or clean, because it measures both what is found and what stays clean.
- 2026-12-30: left open. Missing: the list of the 60 folders, the verdicts and the counts in this ticket. No report of the counts was found.
- 2026-12-30 — Dropped, by D526 (a): it measures the folder judge from before 0.80.1, which no longer runs.
