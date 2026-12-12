---
name: run-eval
description: Runs the eval cases of the review and design skills from a session, from the fixture to the grade, with the integrity pass, the cost from the transcripts, the per-case comparison of 2 suites and the scripts of the one-shot work, and gives the rules for scoring a run on the code of a project. Use when you run 1 eval case, a full eval suite, a one-shot run or a comparison of 2 suites, when you read the cost of a run, and when you score a run on real code.
---

# Running the eval cases

Contents: 1. Before a run · 2. 1 case · 3. The integrity pass · 4. A full suite · 5. The bar of a suite · 6. The per-case comparison · 7. The cost of a run · 8. Spending · 9. Runs on the code of a project · 10. The one-shot work

A case of the review is run from a session, because `claude plugin eval` cannot grant the Workflow tool the calls a review needs. `plugins/laminar/evals/README.md` says what a case holds.

## 1. Before a run

- Add an eval case, start a compare run or write a report only where a ticket or a ruling names the question it answers, because each case adds its cost to every later suite.
- A suite and an end-to-end run spawn the installed agent bodies, so deploy the version under test first by the skill `move-the-version`. A run before the deploy tests the old judges.
- Start the session in a clean folder or in the reviewed repository, never in this repository while it holds many uncommitted changes. Claude Code adds a snapshot of the git status of the start folder to the first message of every agent, and it grows with every uncommitted change, so 2 costs compare only where both sessions started in the same kind of folder. A write-up of a cost says where its session started.
- Confirm a script fix, at 0 agent cost, by re-running the merge and the render on a stored run folder, never by a new run. Repair a report that an old version rendered with a script of this skill, never by a Workflow replay, which runs agents again on most runs.

## 2. 1 case

1. Build the fixture: `node plugins/laminar/evals/grade.mjs --build <folder> <case>`, where `<case>` is a folder such as `plugins/laminar/evals/review/<name>`. It prints the range or the diff to review.
2. Read the judge types of the case: `node plugins/laminar/evals/grade.mjs --judges <case>`, with the path of the case folder. Count the prepared items before you start the judges.
3. Review the range or the diff with the 5 session steps of `plugins/laminar/skills/review/SKILL.md`, as written there, with the judge types of the case.
4. Grade: `node plugins/laminar/evals/grade.mjs <case> <run folder>/review.md`. It grades against `expected.md` of the case; where the last line of its `## Must not appear` list is `Any other finding`, any finding that no expected item matches fails the case.

The cases of the skill `design` stand under `plugins/laminar/evals/design/`, and its `README.md` says how they run. A case that holds `task.md` runs the designer and its shape runs to step 10 of the skill, with no writer, and costs about $9 per case per run; `node plugins/laminar/evals/grade-design.mjs <case> <results folder> --repo <fixture>` grades its `design-model.json` at $0. A shape case, which holds `shape.json`, runs 1 shape run with `--scales method,class` and the judge types of its `judges.txt`, about $0.15 per case per run, and `grade.mjs` grades its `review.md`. State the estimate before such a run, by section 8.

## 3. The integrity pass

Run `node .claude/skills/run-eval/scripts/eval-integrity/check.mjs` from the repository root after a change to a case, to a script of the review or to the cases of a suite. It makes no model call. It checks that every fixture builds, that every expected line and every forbidden line is live for a judge type that can raise its check, that the code under review is byte for byte the same between the 2 latest suites of the gate folder, and that no suite skipped a case its release commit held. The gate folder is `gateFolder` of your local settings. Its `README.md` says how it finds the 2 suites and how to start fresh; with fewer than 2 suites it checks everything but the drift.

## 4. A full suite

- `scripts/suite/README.md` gives the 5 steps of the suite driver: prepare, judge, collect, verify and grade.
- Start at most `evalCasesAtOnce` cases at a time, by the maintainer settings, and check each task output for a usage limit before the merge: too many cases at once hit the usage limit of the account, and a failed agent leaves its case without a grade.
- Start each case with a wrapper script that holds the shipped workflow with its arguments, run by `scriptPath`, so the prepared object never passes through the session. Start 1 top-level Workflow tool call per case, because a child workflow cannot call another workflow.
- In a workflow script, `workflow(<name or ref>, <args>)` takes the args as its 2nd parameter; args put inside the first object reach the child as undefined.
- A suite or A/B path never names a case: give each built fixture folder and each run folder a neutral name, such as `case-NNN`, because a judge reads the path of its unit. A measured path probe showed that 1 path segment that named the case moved 5 of 7 expected lines, up to 12 of 12 where the neutral path gave 0 of 12.
- Count the judge calls that started again apart from the first calls when you read the agent count of a run: a call that returned nothing usable starts again, and a call that returned an empty list does not.

## 5. The bar of a suite

A full suite is a smoke test. It passes where it lands within 3 cases of the last suite and raises no new forbidden line that a per-case A/B confirms, because 3 suites on near-identical inputs varied by about 3 cases. The gate of a change to an agent body is the per-case A/B of the skill `test-agent-wording`, never a suite. In a batched release, the full suite of the release is the control of every body edit in it: read it case by case with `suite-compare.mjs` and never by its total, and run an attribution A/B, the old body against the new at 12 calls per arm, only on a case that newly fails on a judge type that changed.

The bar of a whole run, the gate on new tokens, the budget of each case, `budget.json`, and the way to price the controls per judge type stand in `references/bar-of-a-run.md`. Price the controls there before you propose an A/B. `node .claude/skills/run-eval/scripts/reset-budgets.mjs <measured per-case json> <label>` writes the `budget.json` of the review cases from the measured cost per case of a run. A bar moved after a run settles less than 1 written before it, so every write-up says which bar it judged the run against. The agent count is no gate.

## 6. The per-case comparison

Compare 2 suites case by case, never by their totals: run `node .claude/skills/run-eval/scripts/suite-compare.mjs --old <earlier suite folder> --new <later suite folder>` from the repository root. It grades the first repetition of each case of both suites against the `expected.md` of the working tree, and prints per case the grade in each suite, the expected lines that newly fail or newly pass, the forbidden lines that newly appear, the lines that stopped, and whether the code under review changed, by the method of `scripts/eval-frozen-compare.mjs`; a new failure on a case whose code under review changed may come from the scripts and not from the judge.

Then it lists the dead forbidden lines, which no run of either suite raised and which no code under review of either suite asks a judge about, and closes with 1 summary line: the pass totals and whether the later total is within 3 of the earlier. The summary line never stands alone: from 0.70.1 to 0.70.2 the total moved by 2, within 3, while 5 cases newly failed on new forbidden lines, and only the case table showed them. A suite read only by its total hides a new failure behind an old one and never shows a dead forbidden line. It exits 0, and 1 with `--fail-on-new-failure` where a case newly fails; it makes no model call.

## 7. The cost of a run

Read the cost of each agent from the workflow transcripts under the folder of the session, `subagents/workflows/<run id>/`, 1 for each judge workflow call and 1 for each verify call. `node .claude/skills/run-eval/scripts/run-usage.mjs <transcript folder> ... <usage.json>` sums them for `grade.mjs --usage`. Under `scripts/cost/`, `per-agent.py` and `attribute-tokens.py` give the table per agent and the source of new tokens, and `per-agent.README.md` says how; `judge-cost-averages.mjs` gives the average cost per judge role, behind the cost plan of the review. A transcript logs every streamed block of a call with the same usage, so these tools key on the request id. A turn that ends in a tool call logs no completing usage, so `usage.json` gives `output_recovered_tokens` and `output_unmeasured_turns` beside the total. Read the gate on new tokens, which are the cache writes, the uncached input and the output, because a cache read bills at about a tenth of an input token.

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
