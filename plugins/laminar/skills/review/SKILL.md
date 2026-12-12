---
name: review
description: Reviews code against the 3 qualities of high-quality code in Laminar Software Design, which are simple to understand and change, correct in behavior, and fast enough for its purpose. Simplicity is judged by the cognitive failure a reader meets, correctness by the decisions that prevent errors and the tests that verify behavior, and performance by waste a known alternative avoids. Use when the user asks to review code, a pull request, a branch, a commit, files, a folder, or a module; asks whether code is simple, well named, well structured, well bounded, or well tested, whether its types allow invalid states, or whether it runs I/O in a loop; asks for a design or abstraction review of existing code; or names Laminar Code Review or asks to check code against the book. Prefer it over a general review for a question of design, not of 1 specific bug. Not for a bug hunt or a quick look, because it does not find logic errors, judges waste and not speed, and takes minutes.
compatibility: Runs in Claude Code only, because it needs the Workflow tool and the agents of the plugin laminar.
---

# Laminar Code Review

**You run 5 fixed steps in order, with 1 cost check between step 1 and step 2, and decide nothing else.** At the cost check the user decides and you pass the answer on. You pick the target and the 3 placeholders below, and every id, every file of the code under review and every agent belongs to the scripts and the 2 workflows.

**Say what you are reviewing in 1 short line before you start.** One line such as `Reviewing <remote>/<default>...HEAD in the orders service.` is the whole of it.

To answer a question about how the review works, what a track or a check judges, or what a section of a report means, read `<skill>/reference.md`. A running review never needs it.

## The 3 placeholders

| Placeholder | What you write for it |
|---|---|
| `<skill>` | the folder this file sits in |
| `<run>` | a new empty folder for this run, of your own, outside the tree under review |
| `<target>` | the user's tree, as an absolute path |

Keep the double quotes the commands below put around each placeholder, so a path with a space in it still works.

Choose the remote `<remote>` with git alone. Where `git remote` lists 1 remote, use it. Where it lists `upstream`, use `upstream`. Else use the remote of the upstream of the current branch, which is the part before the first `/` of what `git rev-parse --abbrev-ref --symbolic-full-name "@{upstream}"` prints. Else use `origin` where it is listed. Else ask the user.

Find the default branch `<default>` in this order, and never run `git remote set-head`: the name that `git symbolic-ref --short refs/remotes/<remote>/HEAD` prints, without its `<remote>/` start; else the name after `ref: refs/heads/` in what `git ls-remote --symref <remote> HEAD` prints; else `main` and then `master`, the first that `git rev-parse --verify --quiet <remote>/<name>` or `git rev-parse --verify --quiet <name>` finds; else ask the user.

The base is the default branch as the remote holds it. Run `git fetch <remote> <default>` before step 1, which moves no local branch and not the checkout, and use `<remote>/<default>` as the base, because a local default branch can be weeks old and then brings changes that are already merged into the review. Where the repository has no remote or the fetch fails, use the local default branch, and say in your first line that the base is local and can be old.

The first command takes `--range`, `--files`, both together, or `--diff` alone. `--range` is for a pull request, a branch, a commit, a tag or "my changes", with `<remote>/<default>...HEAD` or the base you were given where the user names none. `--files` is for named files, a folder, a module or a package: it takes the paths after it, separated by spaces, and alone it reviews them as whole files, so every line of them counts as changed. Where `--range` and `--files` stand together, the review reads only the change of the range inside the named paths, so each named file or folder is reviewed by its changed lines, the folders of those files are still judged as modules, and the kinds of change are read against the range inside the same paths. `--diff` takes the path of a patch file, only where no tree is available, and where it is given, the script reads only the patch and ignores `--range` and `--files`. `--exclude` takes path prefixes the review leaves out entirely, which the banner then names as reviewed by nobody.

Where the user gives a range, such as `HEAD~1..HEAD` for 1 fix commit or 2 commit ids, pass it as it is: the base above is only for a review where the user names none. The review then marks only the hunks of that range as the change and judges only the abstractions they touch, and a range that changes only blank lines or formatting plans no check.

A range with 2 ends, such as `<remote>/<default>...HEAD`, reads only commits, so changes the user has not committed are not reviewed. Where the user asks for those changes too, pass 1 end only, such as `--range <remote>/<default>`: the script then compares that base with the user's checkout, which holds the changes not committed, and a new file that git does not track yet is still left out.

`--kind-base <revision>` goes with `--range` only. The review still judges only the change of the range, and `review.sarif` then gives each finding the kind of change of its abstraction, which is unchanged, moved, modified or created, against that revision and not against the base of the range. The merge also reads whether a finding is in the change against the lines changed since that revision, so a finding on a line an earlier round changed stays in the change. Pass it where the range starts at the last reviewed commit of a branch: give the merge base of the branch as the kind base. Without it, the kinds are read against the base of the range. `review.sarif` also gives a kind to each related abstraction and each related place of a finding, and `baselineState` says whether the finding is in the change; `<skill>/reference.md` says how a tool reads them.

`--whole-files <path ...>` goes with `--range` only, and each path it names must lie inside a path of `--files`; otherwise the script stops. It takes paths separated by spaces or commas, and it changes nothing for a review that does not pass it. Pass it where a round of a branch moved, renamed or removed code, so its moved types are judged as on the branch and not only by the lines the round changed. A file that the range renamed to another stem, named by its old or its new path, is judged at every scale, as a created file is. Every other named file, a file moved with the same stem among them, is judged at module and class scale on every track, and the design checks start from every method of it; a method that the range did not change gets no method item and no variable item. A named folder gets its module item on every track. The kinds of change and `baselineState` stay what the lines of the range and the kind base say, so a finding on a file judged whole can be `unchanged`: the old method bodies under a new class name are not new code. The cost plan and the scope line of `review.md` name the files judged whole. A file that existed before the branch and that the range renamed is judged whole too, which a review of the whole branch does not do, and its member results are then `unchanged`, not new.

For a pull request or a branch, fetch its head first and pass the head as a ref where one exists, such as `--range <remote>/<default>...<remote>/<branch>`, and not as a bare commit id, because a later review of the same branch then uses the same worktree again. The script reads a range with 2 ends in a worktree of its own, never in the user's checkout.

Where the user names a pull request by its number, read it with git alone. List its refs with 1 call, `git ls-remote <remote> refs/pull/<number>/merge refs/pull/<number>/head refs/merge-requests/<number>/merge refs/merge-requests/<number>/head refs/pull-requests/<number>/merge refs/pull-requests/<number>/from`, because each host names them in its own way. Where a merge ref is listed, fetch it with `git fetch <remote> <that ref>`, read its 2 parents at once with `git rev-parse "FETCH_HEAD^1" "FETCH_HEAD^2"`, and pass `--range <first>...<second>`: the first parent is the target branch of the pull request and the second its head. Where only a head ref or a from ref is listed, as for a pull request with conflicts, fetch it, pass `--range <remote>/<default>...<the commit ls-remote listed for it>`, and say in your first line that the base is the default branch. Where no ref is listed, as on a host that publishes no pull request refs, ask the user for the name of the branch.

## Step 1, Prepare

Run both commands in 1 Bash call.

```bash
node "<skill>/scripts/runReview.mjs" extract --run "<run>" --repo "<target>" --range "<range>"
node "<skill>/scripts/runReview.mjs" prepare --run "<run>"
```

The extract command prints `run folder:` with the absolute path of the run folder. Use that path for `<run>` in every later step.

The prepare command prints a `RESULT` line and writes the same object to `<run>/prepare-return.json` and to `<run>/prepare-return.workflow.js`. The judge workflow reads that object from `<run>/prepare-return.workflow.js` itself, so never pass it as an argument.

Where a command stops with an error, show its error line to the user and stop: run no later step and write no file in its place.

Where the user asks to review only some scales, some folders or some judges, add the flag for each to the prepare command, with its values joined by commas. `--scales` takes `application`, `module`, `class`, `method` and `variable`, so a loop that reviews its change up to the class scale passes `--scales application,module,class`. `--paths` takes path prefixes from the root of the repository, such as folders; a prefix that names a file keeps the checks of that file and drops the module checks of its folders; a prefix that names a file may end in `#<method>`, once per method, such as `src/Cart.java#addLine#removeLine`, and then the method and variable judges read only those methods of that file. `--judges` takes judge types, such as `simplicity-class` or `judge-simplicity-class`; where the command stops on a judge type it does not know, it prints the known ones. The 3 flags only narrow the review, and never add a scale, a path or a judge that the change does not hold. The report names the narrowed scope: `review.md` prints a `**Scope**` line after the banner, such as `**Scope** · filtered when the review was started · scales: application, module, class · left out: method 5, variable 0`, which also names the judges and the paths where they were set, and `review.sarif` writes the same scope under `runs[0].properties.scope`, with `scales` in upper case, `judges` as the full judge types and `paths` as the prefixes.

## A shape check, in place of step 1

Where the user, or the skill `design` of the plugin laminar, asks to check a planned shape before code is written, such as a plan file, a tree of folders or sketches of classes, run a shape check. Convert the input into 1 shape model by `<skill>/shape-model.md`, write it as a JSON file in a folder outside the tree under review, and run 1 command in place of the 2 commands of step 1, where `<model>` is the path of that file:

```bash
node "<skill>/scripts/runReview.mjs" prepare --run "<run>" --repo "<target>" --shape "<model>"
```

The command reads the tree and changes nothing in it, and it stops where `<run>` lies inside `<target>`. What the shape model holds decides which judges run, and `--judges` and `--scales` can only narrow them. Then go on with the cost check and steps 2 to 5 as they stand. The report names the run as a run in `shape mode`, and every finding of a shape run is in the change.

## The cost check, between step 1 and step 2

The `RESULT` object of the prepare command holds `costPlan`, 1 line that ends in `above the threshold of 750 calls or 2.0M new tokens: no` or `... : yes`. The same line gives `dollars about`, the list price of the review at the default models of its agents, up to and after the screen, and, before the threshold words, `threshold 2.0M new tokens about`, the price of the threshold at the same rate. Where it ends in `no`, go on to step 2 at once and ask nothing. A review of a pull request almost always ends in `no`. Where it ends in `yes`, dispatch nothing yet: read `<skill>/cost-check.md`, do what it says, and only then go on to step 2. The same line names `judge workflow waves`, the number of calls step 2 makes to the judge workflow, which is 1 for almost every review. Before the threshold words, the same line also gives the cost of a run of the application, module and class scales only, under `application, module and class only`, where the run is not already limited to those scales. The cost question offers that run only where the line ends in `yes`. Where the user asks for the application, module and class scales only and the line ends in `no`, run prepare again in the same run folder before step 2, and never run extract again: `node "<skill>/scripts/runReview.mjs" prepare --run "<run>" --scales application,module,class`. Then go on to step 2 with the `RESULT` object of that prepare command.

## The task output of a Workflow call

The task output of every Workflow call below holds the object the workflow returns under `.result`, beside other keys such as `summary` and `logs`. Where a step writes a return to a file, write only that `.result` object, never the whole task output.

## Step 2, Screen and Judge

```
Workflow({ name: "laminar:laminar-review-judge", args: {
  runFolder: "<run>"
} })
```

It returns the possible findings, the covered paths, the checks no judge ran, the counts and the I/O screen.

Where a Workflow call fails or its task output holds no `.result`, call it again once with the same arguments. Where it fails again, show the error to the user and stop. Never write a return file of your own.

**Where `waves` in the `RESULT` object holds more than 1 entry, call the judge workflow once per wave, one after the other, and never 2 at once.** Each call carries `runFolder` and `wave`, the number of the wave, 1 for the first call, then 2, and so on up to the number of entries in `waves`. Start a call only after the call before it has returned.

```
Workflow({ name: "laminar:laminar-review-judge", args: {
  runFolder: "<run>",
  wave: <N>
} })
```

As soon as a wave's call returns, write its `.result` with the Write tool to its own file, `<run>/returns/possible-findings-<N>.json`, where `<N>` is the number of the wave, and then start the next wave.

## Step 3, Merge

Write the `.result` of the judge workflow's task output with the Write tool to `<run>/returns/possible-findings.json`, then run the merge alone in 1 Bash call.

```bash
node "<skill>/scripts/runReview.mjs" merge --run "<run>" --findings "<run>/returns/possible-findings.json"
```

Where step 2 ran in more than 1 wave, every possible findings file is already written, so run only the merge, with every possible findings file after `--findings`, joined by commas and in the order of the waves.

```bash
node "<skill>/scripts/runReview.mjs" merge --run "<run>" --findings "<run>/returns/possible-findings-1.json,<run>/returns/possible-findings-2.json"
```

The merge command prints a `RESULT` line and writes the same object to `<run>/merge-return.json` and to `<run>/merge-return.workflow.js`. The verify workflow reads that object from `<run>/merge-return.workflow.js` itself, so never pass it as an argument.

Where the merge stops with an error, show its error line to the user and stop. Never change a possible findings file by hand to make the merge pass.

## Step 4, Verify

**Read `refuterCalls` under `counts` in the `RESULT` object the merge printed.** Where it is 0, no possible finding goes to a second read, so do not call the verify workflow: write `{"verdicts":[],"refutations":[],"notVerified":[]}` to `<run>/returns/verdicts.json` with the Write tool and go to step 5, where that file takes the place of the object the verify workflow returns. Else call it.

```
Workflow({ name: "laminar:laminar-review-verify", args: {
  runFolder: "<run>"
} })
```

It returns `verdicts`, `refutations` and `notVerified`.

Where a Workflow call fails or its task output holds no `.result`, call it again once with the same arguments. Where it fails again, show the error to the user and stop. Never write a return file of your own.

**Where `verify` in the merge `RESULT` object holds `waves` with more than 1 entry, call the verify workflow once per wave, one after the other, and never 2 at once.** Each call carries `runFolder` and `wave`, the number of the wave, 1 for the first call, then 2, and so on up to the number of entries in `waves`. Start a call only after the call before it has returned.

```
Workflow({ name: "laminar:laminar-review-verify", args: {
  runFolder: "<run>",
  wave: <N>
} })
```

As soon as a wave's call returns, write its `.result` with the Write tool to its own file, `<run>/returns/verdicts-<N>.json`, where `<N>` is the number of the wave, and then start the next wave.

## Step 5, Report

Write the `.result` of the verify workflow's task output with the Write tool to `<run>/returns/verdicts.json`, then run the render alone in 1 Bash call.

```bash
node "<skill>/scripts/runReview.mjs" render --run "<run>" --verdicts "<run>/returns/verdicts.json"
```

Where step 4 ran in more than 1 wave, every verdicts file is already written, so run only the render, with every verdicts file after `--verdicts`, joined by commas and in the order of the waves.

```bash
node "<skill>/scripts/runReview.mjs" render --run "<run>" --verdicts "<run>/returns/verdicts-1.json,<run>/returns/verdicts-2.json"
```

The input `decided-review: <file>` names the file `plans/<n>/decided-review.json` of a ready plan of the skill `design`, or the file `shape-runs/<n>/decided-review.json` of 1 of its shape runs. Where the user or the calling session gives it, add `--decided-review "<file>"` to the render command, and for a review of a range also the `--repo` and `--range` of the extract. The file applies whenever the commit that `baseCommit` of the file names is an ancestor of the head of the reviewed range and lies inside that range, so a closing review that starts at an older base, such as the release base, applies it too. Given the range, the render checks this and, where it does not hold, applies no decision and says why. The render then moves each result that a decision of the file holds out of the items into the section `## Decided by the design` of `review.md`, beside the decision, and `review.sarif` gives the result an accepted suppression. A result that combines 2 or more checks at 1 line leaves the items only where a decision holds each of its checks. These results are decided, not findings, so do not pass them on as findings. In a shape run, the render also moves each kept result on the code that the file lists under `judgedUnchanged` to the items to consider, with a question that names the earlier shape run that judged that code unchanged. An item can end in a bullet `Related to a decision:`, which names a decision of the file on a sibling of its abstraction, or on the class or a member of it, with the same check. That item stays open, so pass it on as a finding.

Where the render stops with an error, show its error line to the user and stop.

**Then read `<run>/review.md` and show it in the conversation.** Name `review-evidence.md` beside it as the evidence, and do not repeat it. The considerations under `## To consider` are questions to the author and not findings, so pass them on as questions. `review.sarif` sits beside both for a tool that wants it. Where you pass the report on, into a pull request comment or anywhere else, carry the check name, the name of the abstraction and the fixed direction word for word, because a paraphrase drops what the finding names.

**Never spawn an agent of your own and never write a file the steps above do not name.** A finding loses its quoted evidence at every hop.

## The models and the efforts

The model and the effort of every agent are set in its own agent file: Sonnet at low effort for `review-screen-presence` and `review-screen-io`; Sonnet for every judge, at high effort for `review-judge-simplicity-class`, at medium effort for `review-judge-simplicity-variable` and `review-judge-correctness-test-plan`, and at low effort for every other judge; Sonnet at medium effort for `review-refuter`; and Opus at medium effort for `review-verifier`. The `models` and `effort` arguments of either Workflow call override them per role: the word `judge` moves every judge together, the word `screen` moves both screens, the word `refuter` moves every refuter call, and the word `verifier` moves every verifier call. The word `judge` never moves the refuter.
