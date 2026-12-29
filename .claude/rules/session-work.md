# Rules for the work of a session in this repository

Contents: 1. Subagents make the changes · 2. The brief of a subagent · 3. The spending limits · 4. Deletes · 5. Code and questions put to a person · 6. Background tasks · 7. The status of a track

The values these rules name stand in the maintainer settings, `.claude/maintainer-settings.json`, with your local settings over them, and the ruling behind each stands in the decisions record.

## 1. Subagents make the changes

Give every change to a file to a subagent, and use the main session to coordinate the work and to review the result with the person who runs the session, because every edit made in the main session fills its context. This holds also for an edit of 1 sentence, for the checks after an edit, a move of the version, research, the write-up of a measurement and the writing of a brief. Reads and short greps that the main session needs to decide stay in the main session. The main session itself writes the line of a ruling, by `.claude/rules/decider.md`, section 4, and a new row of the vocabulary that a subagent reports, because both are short and must stand before the work that follows. Give each step of a ticket a fresh subagent that does that 1 step, writes its result into its report and ends, and let a subagent whose step grows beyond its brief stop and report, because every turn of a subagent reads its whole context again; where a BMad skill such as `bmad-build` runs the steps, its own split of agents holds.

Each subagent runs on the model of its kind of work, by `subagents.models` of the maintainer settings:

- Haiku (`search`): searches, greps, counts, lists and status checks, where the answer is a number or a place and no code is read for its meaning.
- Sonnet: script, harness and test code (`code`), records, tickets, briefs and reports (`records`), runs of an eval, a replay or the checklist (`operation`), copies of local data and the version move (`landing`), and a trace that reads code to answer a question of fact (`trace`).
- Opus: edits of shipped prose and wording variants (`shippedProse`), every read of the book that decides a rule (`book`), audits, critical reviews and the review of a change before it is committed (`review`), design reasoning and the diagnosis of a miss (`design`), and eval cases with expected or forbidden lines and the reading of a run on a project repository (`evalCases`). The model of an A/B arm is the model under test, as its arm file says.

A job of 2 kinds runs on the model of its riskier part. Note a Sonnet or Haiku result that needed rework in the ticket of its track, by section 7, so the maintainer can review the split.

## 2. The brief of a subagent

Write each brief with the files, the exact changes, the checks to run and what to report. A brief that edits a shipped file names the rules files of its paths and the vocabulary, so the subagent works by the same rules as the main session, and names its last checks by `AGENTS.md`, *The checklist*: the rules checks, and by their paths the tests of what it changes.

A hook gives a subagent of the types general-purpose, claude, Explore and Plan the text of `.claude/skills/hook-scripts/scripts/subagent-rules.md`, with the limits on git, scratch folders, closed files, searches and paid runs, so a brief names only what differs from it. A brief to a subagent of another type states these limits itself. The git guard allows a subagent only the reading forms of `hooks.git.subagentReadingForms` of the maintainer settings, in every repository, so a brief can never allow a git write. In another repository, such as a project repository, a subagent runs no git command unless its brief allows git reads. A brief that lets a subagent write a script says that the script runs only those reading forms, because the guard does not see git inside a script.

A subagent checks the files on disk and never trusts the git status in its prompt, because that status is a snapshot of the start of the session; start a subagent that must see uncommitted edits without `isolation: "worktree"`, because such a worktree holds only the last commit.

A brief that runs tests, scripts or an eval sets `TMPDIR` to a folder of its own outside every git working tree, under the name of its subagent, such as in a folder of the track under `/var/tmp`, so parallel tracks never fill or clean the temporary folder of each other, and the tests that refuse a temporary folder inside a git working tree pass. Name a folder on disk, and never one in `/tmp`, which is a small file system in memory on many machines: it can run out of file entries, and tests then fail for no reason of their own. The folder `.workspace/tmp/` is the own scratch folder of a person and never the `TMPDIR` of a subagent, and every rules check that reads ignored files leaves it out.

A brief that searches an ignored folder, such as `.workspace/`, names `rg -uu` or the full path of the system `grep`, because the shell of a person may wrap `grep` so that it skips ignored files, and an empty search then reads as a clean result.

## 3. The spending limits

The person who runs a session pays for its runs, so the limits are theirs: `spending` of the maintainer settings, where the shared file holds low defaults and each person sets their own limits in their local settings. A new teammate's session therefore asks before it spends.

Run an A/B or a replay without asking only where its estimate is under `spending.abTestOrReplayDollarsWithoutAsking`, and create, rewrite and run the code-style eval cases without asking only where `spending.codeStyleEvalsWithoutAsking` is true. Wait for the go of the person who runs the session before a full eval suite of the review, a full review run, and 2 or more A/Bs, replays or suites that start together, where `fullSuiteNeedsGo`, `fullReviewRunNeedsGo` and `runsAtOnceNeedGo` are true. The arms of 1 A/B or of 1 replay under the dollar limit are 1 run and need no go. Subagents and workflows may run side by side within these limits. A decider gives this go only where the person who runs the session gave it that power in their own words, because the money is theirs.

State the estimate before every paid run and the measured cost after it; the skill `run-eval`, section 8, gives how to build the estimate and when a run stops.

While agents work, the main session reads the usage of the account every 2 hours, also at night, and where a ticket has used more than its estimate, the work stops at the next safe point until the person who runs the session decides.

## 4. Deletes

Never write a delete whose path is built from a shell variable, a command substitution, a glob or the home folder, in `rm`, `find -delete` or a script you write, because an empty or wrong value deletes the wrong tree. First check whether the target exists, because a new folder often needs no delete, and where a delete is needed, write its full literal path. The git guard refuses `rm -rf` on such a path, and it does not see `find -delete`, a plain `rm` or a script.

## 5. Code and questions put to a person

Write every code example that you show a person by the skill `laminar:code-style`: each method name starts with a verb and says what it returns, as get passengers with check-in or create boarding pass, and a plain loop stands where a stream gives no clear gain.

State an objection or a design question in plain words, and then show the code: the type declaration with its fields and every public method signature, and both forms side by side where the question is a choice. A person judges a design from the code a caller sees, so a class name, a label or a summary sentence gives them nothing to check, and the question comes back unanswered. When 1 claim returns in a new form, bring the code the first time, and do not work around the claim. Before you propose a change of wording, read the book's words on it and what the decisions record already holds on it.

Before you ask whether a ruling on 1 piece of code holds for every case, count at $0 on the stored review runs and the eval cases the places it would change, and put the count and the places beside the question, because a judge rule that speaks once in a thousand items is paid in every judge call.

Put a question on a domain object or an abstraction in a shop domain, such as orders, carts and shipments, also where a decider or its critic carries it, and translate the case into that domain first, because every member of the team reads a shop domain the same way. An eval case, a script proof and a naming example may stay in any fictional domain.

## 6. Background tasks

Stop each subagent by its task id, and end each background shell, once its report or its output is recorded, so no idle task stays open until the session ends. Never stop a task by a pattern over processes, never stop a process that this session did not start, and never touch a running paid launch or its watcher. A waiter for a run waits on the end file of the run or on the exit of a process that this session started, never on `pgrep -f`, because a pattern can match the command line of the waiter itself, and the waiter then never ends.

## 7. The status of a track

Update the status of your track after each larger step, such as a run that starts or ends, a commit that lands or a ruling that is recorded, without being asked. The status stands in the ticket of the track in BMad: set it with the Product Owner of BMad (`bmad-method:bmad-agent-po`), in the states and fields that BMad defines, and write the next steps where BMad keeps them for the ticket. Any member can then continue the track from a fresh session, such as after a usage limit. A question that falls outside the ticket of your track becomes a ticket in the backlog of BMad, with the Product Owner, and your track goes on, so the idea is kept and another session can take it.
