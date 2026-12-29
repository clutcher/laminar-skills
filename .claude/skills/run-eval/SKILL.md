---
name: run-eval
description: Runs the eval cases of the skills review and design, also those of the review by failure, from the fixture or the document to the grade, with the integrity pass, the cost from the transcripts, the comparison of 2 suites, the blind judge of unlisted results and the scripts of the one-shot work, and gives the rules for scoring a run on the code or the document of a project. It also holds the trigger eval, which shows whether a request in the words of a user starts the right skill. Use when you run 1 eval case, a full eval suite, the trigger eval, a one-shot run or a comparison of 2 suites, when you read the cost of a run, when a run reports results that no case line names, and when you score a run on real code or a real document.
---

# Running the eval cases

Contents: 1. Before a run · 2. 1 case · 3. The integrity pass · 4. A full suite · 5. The bar of a suite · 6. The per-case comparison · 7. The cost of a run · 8. Spending · 9. Runs on the code of a project · 10. The one-shot work · 11. The trigger eval · 12. The small evals

A case of the review is run from a session, because `claude plugin eval` cannot grant the Workflow tool the calls a review needs. `plugins/laminar/evals/README.md` says what a case holds.

## 1. Before a run

- Add an eval case, start a compare run or write a report only where a ticket or a ruling names the question it answers, because each case adds its cost to every later suite.
- A session spawns the installed agent bodies, so a suite or an end-to-end run started as usual tests the old judges. Freeze the version under test with `freeze-version.mjs`, start the session with `--plugin-dir` on `plugins/laminar` of the copy, and prove before the first paid batch that the loaded agents come from that copy. Where a run must use the installed plugin, deploy first by the skill `move-the-version`.
- Start the session in a clean folder or in the reviewed repository, never in this repository while it holds many uncommitted changes. Claude Code adds a snapshot of the git status of the start folder to the first message of every agent, and it grows with every uncommitted change, so 2 costs compare only where both sessions started in the same kind of folder. A write-up of a cost says where its session started.
- Confirm a script fix, at 0 agent cost, by the command that proves a review against all stored runs, `scripts/prove-code-review.mjs`, never by a new run. Repair a report that an old version rendered with a script of this skill, never by a Workflow replay, which runs agents again on most runs.

- Start every paid run as a fresh headless session with no conversation behind it, as *How a paid run starts* of `plugins/laminar/evals/abstraction-review/README.md` says, and prove it on a run of the review by failure, at $0, with `node .claude/skills/run-eval/scripts/check-run-transcripts.mjs --run <run folder> --transcripts <workflow transcript folder> ...`, with `--agents-folder` for the agents of a frozen copy. It exits with 1 and prints `VOID` where 1 agent holds more than its call, and such a run is not graded.

## 2. 1 case

1. Build the fixture: `node plugins/laminar/evals/grade.mjs --build <folder> <case>`, where `<case>` is a folder such as `plugins/laminar/evals/review/<name>`. It prints the range or the diff to review.
2. Read the judge types of the case: `node plugins/laminar/evals/grade.mjs --judges <case>`, with the path of the case folder. Count the judge calls that the plan names before you start the first stage.
3. Review the range or the diff with the 3 steps of `plugins/laminar/skills/review/SKILL.md`, as written there, with the judge types of the case.
4. Grade: `node plugins/laminar/evals/grade.mjs <case> <run folder>/review.md`. It grades against `expected.md` of the case; where the last line of its `## Must not appear` list is `Any other finding`, any finding that no expected item matches fails the case.

The cases of the skill `design` stand under `plugins/laminar/evals/design/`, and its `README.md` says how they run. A case that holds `task.md` runs the designer and its shape runs to step 10 of the skill, with no writer, and costs about $9 per case per run; `node plugins/laminar/evals/grade-design.mjs <case> <results folder> --repo <fixture>` grades its `design-model.json` at $0. A shape case, which holds `shape.json`, runs 1 shape run with `--scales method,class` and the judge types of its `judges.txt`, about $0.15 per case per run, and `grade.mjs` grades its `review.md`. State the estimate before such a run, by section 8.

The cases of the review by failure of the skill `review` stand under `plugins/laminar/evals/abstraction-review/`, 1 eval document each. `references/abstraction-review-runs.md` gives their run from the frozen copy of the plugin to the grade, the measures at $0, the cost, and the run on a real document with the reading of its findings as right, arguable or wrong by the book.

A result that no line of its case names is only counted by a grader. Where such results decide between 2 versions, or before you call a version good, let a blind judge read them, by `references/blind-judge.md`. This holds for every skill.

## 3. The integrity pass

Run `node .claude/skills/run-eval/scripts/eval-integrity/check.mjs` from the repository root after a change to a case, to a script of the review or to the cases of a suite. It makes no model call. It checks that every fixture builds, that every expected line and every forbidden line is live for a judge type that can raise its check, that the code under review is byte for byte the same between the 2 latest suites of the gate folder, and that no suite skipped a case its release commit held. The gate folder is `gateFolder` of your local settings. Its `README.md` says how it finds the 2 suites and how to start fresh; with fewer than 2 suites it checks everything but the drift.

Run `node .claude/skills/run-eval/scripts/eval-integrity/check-documents.mjs` from the repository root after a change to a case of `plugins/laminar/evals/abstraction-review/`, to a script of a failure under `plugins/laminar/skills/review/analyse-abstractions/` or to a question agent under `plugins/laminar/agents/abstraction-review/`. It makes no model call and needs no gate folder. It fails a case with a line that no run can meet or break, such as a line on a check that no check file holds or on a pair that the run never asks, and a case out of its form. It prints 1 verdict line per case and a summary line. `scripts/eval-integrity/README.md` lists every reason.

## 4. A full suite

- `scripts/suite/README.md` gives the 5 steps of the suite driver: prepare, open a batch, ask, find the calls that did not read their file, and grade.
- Start at most `evalCasesAtOnce` cases at a time, by the maintainer settings, and check each task output for a usage limit before you pass it on with `--return`: too many cases at once hit the usage limit of the account, and a case with a dead call is graded `missing` until its calls are asked again.
- Start each open stage of a batch as 1 top-level Workflow tool call with the `workflowArgs` of the `RESULT` line, unchanged. They name only stage files, so no message passes through the session.
- In a workflow script, `workflow(<name or ref>, <args>)` takes the args as its 2nd parameter; args put inside the first object reach the child workflow as undefined.
- A suite or A/B path never names a case: give each built fixture folder and each run folder a neutral name, such as `case-NNN`, because a judge reads the path of its unit. A measured path probe showed that 1 path segment that named the case moved 5 of 7 expected lines, up to 12 of 12 where the neutral path gave 0 of 12.
- Count the judge calls that started again apart from the first calls when you read the agent count of a run: a call that returned nothing usable starts again, and a call that returned an empty list does not.

## 5. The bar of a suite

A full suite is a smoke test. It passes where it lands within 3 cases of the last suite and raises no new forbidden line that a per-case A/B confirms, because 3 suites on near-identical inputs varied by about 3 cases. The gate of a change to an agent body is the per-case A/B of the skill `test-agent-wording`, never a suite. In a batched release, the full suite of the release is the control of every body edit in it: read it case by case with `suite-compare.mjs` and never by its total, and run an attribution A/B, the old body against the new at 12 calls per arm, only on a case that newly fails on a judge type that changed.

The bar of a whole run, the gate on new tokens, the budget of each case, `budget.json`, and the way to price the controls per judge type stand in `references/bar-of-a-run.md`. Price the controls there before you propose an A/B. `node .claude/skills/run-eval/scripts/reset-budgets.mjs <measured per-case json> <label>` writes the `budget.json` of the review cases from the measured cost per case of a run. A bar moved after a run settles less than 1 written before it, so every write-up says which bar it judged the run against. The agent count is no gate.

## 6. The per-case comparison

Compare 2 suites case by case, never by their totals: run `node .claude/skills/run-eval/scripts/suite-compare.mjs --old <earlier suite folder> --new <later suite folder>` from the repository root. It grades the first repetition of each case of both suites against the `expected.md` of the working tree, and prints per case the grade in each suite, the expected lines that newly fail or newly pass, the forbidden lines that newly appear, the lines that stopped, and whether the code under review changed; a new failure on a case whose code under review changed may come from the scripts and not from the judge.

Then it lists the dead forbidden lines, which no run of either suite raised and which no code under review of either suite asks a judge about, and closes with 1 summary line: the pass totals and whether the later total is within 3 of the earlier. The summary line never stands alone: from 0.70.1 to 0.70.2 the total moved by 2, within 3, while 5 cases newly failed on new forbidden lines, and only the case table showed them. A suite read only by its total hides a new failure behind an old one and never shows a dead forbidden line. It exits 0, and 1 with `--fail-on-new-failure` where a case newly fails; it makes no model call.

To compare the code review with the review of any abstraction on the same code cases, run `node .claude/skills/run-eval/scripts/compare-engines.mjs --present <suite folder> --new <run root> --present-usage <usage.json> --new-usage <usage.json>`, with the run root of `run-headless.mjs --code-cases` and the usage files of `run-usage.mjs`. It grades both with `grade.mjs` on the lines that the new engine checks and answered, prints found, missed, wrong, cost and time, and names every failure that the new engine does not check. `scripts/write-engine-review.mjs --run <run folder>` writes the `review.md` of 1 run of the new engine alone.

To show that a change of the scripts keeps what an agent reads and what a report says, run `node .claude/skills/run-eval/scripts/prove-code-review.mjs` before and after the change, at no model cost, by `references/stored-run-comparisons.md`. That file also gives the comparisons of the small questions and of the extraction, and the truth checks.

## 7. The cost of a run

Read the cost of each agent from the workflow transcripts under the folder of the session, `subagents/workflows/<run id>/`, 1 for each stage of a review. `node .claude/skills/run-eval/scripts/run-usage.mjs <transcript folder> ... <usage.json>` sums them for `grade.mjs --usage`. Under `scripts/cost/`, `per-agent.py` and `attribute-tokens.py` give the table per agent and the source of new tokens, and `per-agent.README.md` says how; `judge-cost-averages.mjs` gives the average cost per judge role, behind the cost plan of the review. A transcript logs every streamed block of a call with the same usage, so these tools key on the request id. A turn that ends in a tool call logs no completing usage, so `usage.json` gives `output_recovered_tokens` and `output_unmeasured_turns` beside the total. Read the gate on new tokens, which are the cache writes, the uncached input and the output, because a cache read bills at about a tenth of an input token.

## 8. Spending

A run stays within `spending` of the maintainer settings, where your local settings override the shared defaults, by `.claude/rules/session-work.md`, section 3. State the estimate before a run and the measured cost after it, and ask the person who runs the session where a run is above the limits.

- Run first the smallest run that could stop the work, at $0 where a fake run or a stored run folder can show it, and write before it starts which result stops the work, because a small run shows a broken harness or a worthless change before the larger sum is paid.
- Build each estimate from the measured cost per case of the last run of the same kind, or of that small run, with every agent call, the operator session and the review of the result in it. Read the measured cost after each case or arm, and stop where it passes 2 times the stated estimate, until the person who runs the session approves a new estimate.
- Iterate a change on the $0 checks, such as the checklist, the fake run and a stored run folder, until they are clean, then gather every case that needs a paid run into 1 batch and run it once, and run again only the cases that failed or changed since, with the whole suite only before a release, because a paid run inside a loop of small edits pays the whole run for each edit.
- A fixture edit needs at most 1 run, and the person who runs the session decides whether it runs. 3 runs of 1 setting measure a model or an effort setting, and never confirm a script change, which section 1 confirms at 0 agent cost.

## 9. Runs on the code of a project

The measurement set of a project, the real cases of the review and the design with the code before each change, stays outside this repository, in the folder that the local setting `measurementSetFolder` names, until the checks skip a measurement set, by `.claude/rules/projects.md`. Everything a run on it writes stays in the project folder of that project, `.workspace/projects/<name>/`, and a tracked text names the project only by its project alias. Where the project is a client folder that holds several repositories, name 1 repository as `<name>/<repo>`, and keep the data of that repository in `.workspace/projects/<name>/<repo>/`. The order, the recall tracks, the triage and the wall between the operator and the scorer stand in `references/scoring-a-project-run.md`.

Start every run on the code of a project in the chosen repository of that project, never in this repository and never in a folder outside it, because the plugin reads the project conventions under `.claude/rules/conventions/` of the start folder by itself. `node .claude/skills/run-eval/scripts/project-run/check-start-folder.mjs --project <name>[/<repo>] --print-repository` prints the path of that repository, which `findProjectRepository` of the maintainer settings resolves. Run the same command without `--print-repository` in the start folder, by the absolute path of the script, before the session starts: it refuses a start folder that is not that repository and names the repository it expected.

A project keeps its narrow rules in its own `.claude/rules/conventions/`. A rule that a run on the code of a project finds, and that holds only for that project, goes into that folder of its repositories, never into the plugin.

Score such a run by these rules:

- The end state of a real change of a project is a direction, never an expected answer, because it can hold faults that still need a refactoring. Where a case or a score compares a run with it, judge each difference on the book, and never count a difference as a miss by itself; the misses in the end state that were agreed stay part of the bar.
- A finding on what the change added or wrote is fixed in the change, and there is no fix later. Never charge a run for a fault that existed before the change, also where the run moved that code or where the fault now shows at the scale of the class; show it beside the count as outside the change, so the scope of a refactoring does not grow with each old fault it shows. A fault of the same kind that the run wrote anew is the run's own, so a count needs evidence that it is the old fault. Never build a test entry that sets aside findings on the change's own code.
- When you compare the findings of a run with the comments of a human reviewer, never call a finding noise only because no comment names it, because the writer of a change fixes many small defects with no comment of a reviewer. Propose a class for each such finding, for a person who knows the code of the project to rule on: fixed later, where the code changed the way the finding asks in a later iteration or by the merge, which is the strongest evidence; still present and valid; wrong, where it misreads the code; or duplicate.

## 10. The one-shot work

The goal of the one-shot work is 0 kept findings after round 1 of design and writing. The release minimum is at most 10 method or value findings after round 1, all fixed in round 2, then a stable 0, where 2 reviews at 0, or 4 of 5 at 0 where more run, count as stable. Report the goal first, the kept findings after round 1 by cause and scale, and the release minimum second, and never name the result after 2 rounds one-shot. The causes of what round 1 keeps stay the work list, also where round 2 closes them.

The scripts of a one-shot run stand under `scripts/one-shot/`, and the head of each says what it does and how it is called: `commit-groups.sh` commits the finished groups of a writer return, `write-decided.mjs` and `round-2-decided.mjs` write the decided lists, `write-union-review.mjs` writes the input of round 2, `grade-sent-to-a-fix.mjs` grades the findings sent to a fix, `read-operator-log.mjs` checks the log of a headless operator, and `read-run-state.mjs` reads a stored design run folder and prints its last finished step and its next step. `commit-groups.sh` reads the paths of the machine from a local file that the variable `ONE_SHOT_ENV` names, which is never tracked. Their tests under `tests/one-shot/` skip with a named reason where the local file or a stored run is absent.

## 11. The trigger eval

The trigger eval shows whether an agent that sees only the descriptions starts the right skill of the plugin. `plugins/laminar/evals/abstraction-review/trigger-cases.json` holds the requests, and the `README.md` beside it gives their form. Run it where a description changed, and add a case for each new input of a skill first.

```bash
node .claude/skills/run-eval/scripts/run-trigger-eval.mjs --estimate-only
node .claude/skills/run-eval/scripts/run-trigger-eval.mjs --plugin-dir plugins/laminar --out <new folder outside every git tree>
```

- Every session starts in 1 git repository of an invented shop, which the script builds in the `--out` folder: the documents and the code of all cases, a remote in a local folder, and a pushed branch with 1 change.
- Each request runs in a headless session of its own, which can read and start a skill, and can start no agent and write no file. It ends after a few turns, so the review itself never runs.
- The estimate is the measured mean of the last full run, `ESTIMATED_DOLLARS_PER_SESSION` in the script. Set it again after a full run whose mean differs.
- Run every case 1 time. Then run each failed case 2 times more with `--cases <number,...> --repeats 2` and a new `--out` folder. A case that fails in 2 of its 3 runs is a defect of a description, or of the case where the request is not clear. Change the description, and run its failed cases again.
- The first skill of the plugin that starts decides the case. `missed` says that none started, and `wrong start` says that another one started first. A skill that starts later is only a `note`, because a session that may run nothing can go on by hand with a second skill. A session with no result is `not run`: start the same command again.
- The sessions load the plugin and the skills that Claude Code brings itself, and no other plugin. So a pass does not show what happens beside another review plugin of a user.

## 12. The small evals

`run-small-eval.mjs` runs 1 case of the code review, 1 document or 1 abstractions file through the 4 commands of `review`, in sessions of its own. A case asks only the judges that its lines name.

```bash
node .claude/skills/run-eval/scripts/run-small-eval.mjs --run-root <folder outside every git tree> --case plugins/laminar/evals/review/<name> --estimate-only
node .claude/skills/run-eval/scripts/run-small-eval.mjs --run-root <same folder> --case plugins/laminar/evals/review/<name> --session-dollars <$> --round-dollars <$>
```

- Give `--case` once for each case. `--document <markdown file>` runs a document with the shipped checks, and `--abstractions <file>` an abstractions file.
- 3 invented skills stand under `tests/fixtures/skills/`: `ship-orders`, `track-deliveries` and `restock-shelves`. In each, 1 name or 1 step does not fit the rest.
- `extract --by-failure` reads a document with text questions, so a paid session answers its text questions first. Its dry run holds the text stages only.
- `--estimate-only` prepares and plans each input at $0. A second call on the same run root goes on with each input that has no report.
- For each input it prints the cost of the sessions, each call with no answer with its reason, and the path of the report.
- A session waits for its workflow until `--session-minutes`, 60 by default, ends it.
- Where a session died after its workflow ended, the next start reads the output of that workflow under `<run root>/tmp`, saves the answers that the open stage still asks for, and says so.
- 1 process works on a run root at a time. A second one stops and names the first, and the lock of a process that no longer runs is taken over.
- The sessions cost at most the round stop and the sessions at once times their limit, and the runner prints that sum. A session with no cost in its log counts as its limit.
- A preparation that fails leaves its folder as `<name>.failed-<n>`, with its cause in `preparation-failed.txt`, so the next start prepares again.
- A small eval takes no case whose patch changes a file that it does not add.
- A finding of a judge gets the second look, as in every review: the answer finder, the refuter and the verifier.
- A finding whose lines do not stand in the code is not shown, and the report counts it.
- The session of a code case may read the folder of the case in the run root by `--add-dir`, because the judges open files in the worktree of its `repo`, beside `run`. The session of a document may read its `run` only.
- It runs the plugin of this working tree, so change no file of the plugin while it runs. The documents of a measurement run from a frozen copy with `run-headless.mjs`, by `references/abstraction-review-runs.md`.
- A case is built by `grade.mjs --build`, which commits in a repository of its own in the run root.
