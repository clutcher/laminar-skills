---
name: review
description: Reviews code, or a design in text, by the book Laminar Software Design, for whether it is simple to understand and change, correct and fast enough. Use when the user asks to review code, a patch, a pull request, a branch, a commit, files, a folder or a module; a design document, an architecture, an API design, a decision record or a folder of documents, in Markdown; or a text in the request, such as a name with what stands behind it, and asks whether the name is good or its parts belong together. Also when the user asks whether code is simple, well named, well structured, well bounded or well tested, allows invalid states or runs I/O in a loop, asks for a design or abstraction review, a review by failure or by the judges, a check of 1 failure alone, or names Laminar Code Review or abstraction-review. Prefer it over a general review for questions of design. Not for a bug hunt, a quick look, a summary or a spelling check, because it finds no logic errors, judges waste and not speed, and takes minutes.
compatibility: Runs in Claude Code only, because it needs the Workflow tool and the agents of the plugin laminar.
---

# Laminar Code Review

**You run 3 fixed steps in order, with 1 cost check between step 1 and step 2, and decide nothing else.** At the cost check the user decides and you pass the answer on. You pick the target and the 3 placeholders below, and every id, every file of the code under review and every agent belongs to the scripts and the workflow.

**Say what you are reviewing in 1 short line before you start.** One line such as `Reviewing <remote>/<default>...HEAD in the orders service.` is the whole of it.

**Choose the steps by what the user asks to review:**

| The user asks to review | What you do |
|---|---|
| 1 Markdown document or a text in the request, and no code | read `<skill>/by-failure.md` and do what it says in place of every step below |
| the same, and asks for the judges | read `<skill>/document-source.md` and do what it says in place of step 1 |
| a folder of documents or an abstractions file, and no code | read `<skill>/document-source.md` and do what it says in place of step 1 |
| code | do the steps of this file |

A document that holds code blocks is still a document. Where the user asks for code and a document together, run 2 reviews, each in its own run folder. The user asks for the judges of a document in words such as *review docs/architecture.md by the judges* or *review this document as you review code*. A question about a document that only the judges ask is such a request too: whether it allows invalid states or a forbidden change of a state, or whether an unusual case could be a normal one.

Read `<skill>/by-failure.md` and do what it says in place of every step below also where the user asks for a review by failure, or names `abstraction-review`, the former name of that review, of any source. The same holds where the user names 1 failure to look for in a document, a text or a skill, such as Prediction Failure in this document, where the failure is Fail Fast, Incomplete Mental Model, Leaked Details, Looped I/O, Prediction Failure or Unnamed Part Failure. It also holds where the user asks whether the name of a skill says what the skill does, and where the user names a folder of own checks. Every other request on code keeps the steps of this file, also a request for an abstraction review of code, and a request on code that names a failure and does not say by failure, such as *check this branch for Over-Extraction*.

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

`--kind-base <revision>` goes with `--range` only. The review still judges only the change of the range, and `review.sarif` then gives each finding the kind of change of its abstraction, which is unchanged, moved, modified or created, against that revision and not against the base of the range. The report also reads whether a finding is in the change against the lines changed since that revision, so a finding on a line an earlier round changed stays in the change. Pass it where the range starts at the last reviewed commit of a branch: give the merge base of the branch as the kind base. Without it, the kinds are read against the base of the range. `review.sarif` also gives a kind to each related abstraction and each related place of a finding, and `baselineState` says whether the finding is in the change; `<skill>/reference.md` says how a tool reads them.

`--whole-files <path ...>` goes with `--range` only, and each path it names must lie inside a path of `--files`; otherwise the script stops. It takes paths separated by spaces or commas, and it changes nothing for a review that does not pass it. Pass it where a round of a branch moved, renamed or removed code, so its moved types are judged as on the branch and not only by the lines the round changed. A file that the range renamed to another stem, named by its old or its new path, is judged at every scale, as a created file is. Every other named file, a file moved with the same stem among them, is judged at module and class scale on every track, and the design checks start from every method of it; a method that the range did not change gets no method item and no variable item. A named folder gets its module item on every track. The kinds of change and `baselineState` stay what the lines of the range and the kind base say, so a finding on a file judged whole can be `unchanged`: the old method bodies under a new class name are not new code. The cost plan and the scope line of `review.md` name the files judged whole. A file that existed before the branch and that the range renamed is judged whole too, which a review of the whole branch does not do, and its member results are then `unchanged`, not new.

For a pull request or a branch, fetch its head first and pass the head as a ref where one exists, such as `--range <remote>/<default>...<remote>/<branch>`, and not as a bare commit id, because a later review of the same branch then uses the same worktree again. The script reads a range with 2 ends in a worktree of its own, never in the user's checkout.

Where the user names a pull request by its number, read it with git alone. List its refs with 1 call, `git ls-remote <remote> refs/pull/<number>/merge refs/pull/<number>/head refs/merge-requests/<number>/merge refs/merge-requests/<number>/head refs/pull-requests/<number>/merge refs/pull-requests/<number>/from`, because each host names them in its own way. Where a merge ref is listed, fetch it with `git fetch <remote> <that ref>`, read its 2 parent commits at once with `git rev-parse "FETCH_HEAD^1" "FETCH_HEAD^2"`, and pass `--range <first>...<second>`: the first parent is the target branch of the pull request and the second its head. Where only a head ref or a from ref is listed, as for a pull request with conflicts, fetch it, pass `--range <remote>/<default>...<the commit ls-remote listed for it>`, and say in your first line that the base is the default branch. Where no ref is listed, as on a host that publishes no pull request refs, ask the user for the name of the branch.

## Step 1, Extract and plan

Run both commands in 1 Bash call.

```bash
node "<skill>/scripts/runReview.mjs" extract --run "<run>" --repo "<target>" --range "<range>"
node "<skill>/scripts/runReview.mjs" plan --run "<run>"
```

The extract command prints `run folder:` with the absolute path of the run folder. Use that path for `<run>` in every later step.

Every command ends with 1 line, `RESULT ` and a JSON object. No agent is asked in this step.

Where a command stops with an error, show its error line to the user and stop: run no later step and write no file in its place.

Where the user asks to review only some scales, some folders or some judges, add the flag for each to the plan command, with its values joined by commas. `--scales` takes `application`, `module`, `class`, `method` and `variable`, so a loop that reviews its change up to the class scale passes `--scales application,module,class`. `--paths` takes path prefixes from the root of the repository, such as folders; a prefix that names a file keeps the checks of that file and drops the module checks of its folders; a prefix that names a file may end in `#<method>`, once per method, such as `src/Cart.java#addLine#removeLine`, and then the method and variable judges read only those methods of that file. `--judges` takes judge types, such as `simplicity-class` or `judge-simplicity-class`; where the command stops on a judge type it does not know, it prints the known ones. The 3 flags only narrow the review, and never add a scale, a path or a judge that the change does not hold. The report names the narrowed scope: `review.md` prints a `**Scope**` line after the banner, such as `**Scope** · filtered when the review was started · scales: application, module, class · left out: method 5, variable 0`, which also names the judges and the paths where they were set, and `review.sarif` writes the same scope under `runs[0].properties.scope`, with `scales` in upper case, `judges` as the full judge types and `paths` as the prefixes.

## A shape check, in place of step 1

Where the user, or the skill `design` of the plugin laminar, asks to check a planned shape before code is written, such as a plan file, a tree of folders or sketches of classes, run a shape check. Convert the input into 1 shape model by `<skill>/shape-model.md`, write it as a JSON file in a folder outside the tree under review, and run 1 command in place of the 2 commands of step 1, where `<model>` is the path of that file:

```bash
node "<skill>/scripts/runReview.mjs" plan --run "<run>" --repo "<target>" --shape "<model>"
```

The command reads the tree and changes nothing in it, and it stops where `<run>` lies inside `<target>`. What the shape model holds decides which judges run, and `--judges` and `--scales` can only narrow them. Then go on with the cost check and steps 2 and 3 as they stand. The report names the run as a run in `shape mode`, and every finding of a shape run is in the change.

## The cost check, between step 1 and step 2

The `RESULT` object of the plan command holds `costPlan`, 1 line that ends in `above the threshold of 750 calls or 2.0M new tokens: no` or `... : yes`. The same line gives `dollars about`, the list price of the review at the default models of its agents, up to and after the screen, and, before the threshold words, `threshold 2.0M new tokens about`, the price of the threshold at the same rate. Where it ends in `no`, go on to step 2 at once and ask nothing. A review of a pull request almost always ends in `no`. Where it ends in `yes`, dispatch nothing yet: read `<skill>/cost-check.md`, do what it says, and only then go on to step 2. Before the threshold words, the same line also gives the cost of a run of the application, module and class scales only, under `application, module and class only`, where the run is not already limited to those scales. The cost question offers that run only where the line ends in `yes`. Where the user asks for the application, module and class scales only and the line ends in `no`, run plan again in the same run folder before step 2, and never run extract again: `node "<skill>/scripts/runReview.mjs" plan --run "<run>" --scales application,module,class`. Then go on to step 2.

## Step 2, Ask the agents

The agents run in stages: first the screens, then the judges, then the agents that check each possible finding. Open the first stage:

```bash
node "<skill>/scripts/runReview.mjs" next --run "<run>" --approved
```

The option `--approved` records that the cost check is done, so pass it only after that check, and only in this first command.

While the `RESULT` object holds `workflow` and `workflowArgs`, a stage is open. Ask it in 2 moves, and repeat them until the `RESULT` object holds `"done": true`:

1. Start the workflow with `workflowArgs` as its arguments, unchanged. In Claude Code, call the Workflow tool with the name of the plugin before the workflow name (`Workflow({ name: "laminar:<workflow>", args: <workflowArgs> })`). Start 1 workflow at a time.
2. When the workflow ends, pass the path of its output file, which the Workflow call names:

```bash
node "<skill>/scripts/runReview.mjs" next --run "<run>" --return "<output file>"
```

The command reads the answers from that file, checks the form of each, saves it, and opens the next stage. So do not read the file, copy it or type an answer. The workflow asks a call that returns nothing 1 time more. The command opens the same stage again 1 time for a call whose answer is out of its form, or that a stopped workflow did not ask. A stage of more than 500 calls opens again after each workflow until no call of it is left. Where you lost the arguments of the open stage, such as in a new session, run `next --run "<run>"` with no other option, and it names them again.

Where a Workflow call fails, or its output file holds no return or a return with `stopped`, the workflow did not run. Remove the cause that the error or `stopped` names, such as a run folder that the session may not read, and call it again once with the same arguments. Where it fails again, show the error to the user and stop. Never write a return file of your own.

## Step 3, Report

```bash
node "<skill>/scripts/runReview.mjs" results --run "<run>"
```

The input `decided-review: <file>` names the file `plans/<n>/decided-review.json` of a ready plan of the skill `design`, or the file `shape-runs/<n>/decided-review.json` of 1 of its shape runs. Where the user or the calling session gives it, add `--decided-review "<file>"` to the results command, and for a review of a range also the `--repo` and `--range` of the extract. The file applies whenever the commit that `baseCommit` of the file names is an ancestor of the head of the reviewed range and lies inside that range, so a closing review that starts at an older base, such as the release base, applies it too. Given the range, the command checks this and, where it does not hold, applies no decision and says why. It then moves each result that a decision of the file holds out of the items into the section `## Decided by the design` of `review.md`, beside the decision, and `review.sarif` gives the result an accepted suppression. A result that combines 2 or more checks at 1 line leaves the items only where a decision holds each of its checks. These results are decided, not findings, so do not pass them on as findings. In a shape run, it also moves each kept result on the code that the file lists under `judgedUnchanged` to the items to consider, with a question that names the earlier shape run that judged that code unchanged. An item can end in a bullet `Related to a decision:`, which names a decision of the file on another member of its class or on a nested type of the same name, or on the class or a member of it, with the same check. That item stays open, so pass it on as a finding.

Where the command stops with an error, show its error line to the user and stop.

**Then read `<run>/review.md` and show it in the conversation.** Name `review-evidence.md` beside it as the evidence, and do not repeat it. The considerations under `## To consider` are questions to the author and not findings, so pass them on as questions. Where the report counts failed checks, such as after a usage limit, say so, and offer to ask them again: run the plan command of step 1 again with the same `<run>` and the same flags, whose cost line then names only the calls that are left, and go on with the cost check and steps 2 and 3. Every answer that the run holds is kept. Where the report counts checks as not judged, say so too, and do not offer to ask them again: no I/O rule says whether their calls run I/O, and `io-unknown.md` in the run folder lists these calls. A failed check and a check that is not judged are never a pass. `review.sarif` sits beside both for a tool that wants it. Where you pass the report on, into a pull request comment or anywhere else, carry the check name, the name of the abstraction and the fixed direction word for word, because a paraphrase drops what the finding names.

**Never spawn an agent of your own and never write a file the steps above do not name.** A finding loses its quoted evidence at every hop.

## The models and the efforts

The model and the effort of every agent are set in its own agent file: Sonnet at low effort for `review-screen-presence` and `review-screen-io`; Sonnet for every judge, at high effort for `review-judge-simplicity-class`, at medium effort for `review-judge-simplicity-variable` and `review-judge-correctness-test-plan`, and at low effort for every other judge; Sonnet at low effort for `review-answer-finder`; Sonnet at medium effort for `review-refuter`; and Opus at medium effort for `review-verifier`. Each call names its model and its effort, so pass none of your own. Where the user asks for another one, add `models` or `effort` beside `stageFiles` in the arguments of every Workflow call of step 2, as an object with the role as the key, such as `"models": { "judge": "opus" }`: the word `judge` moves every judge together, the word `screen` moves both screens, the word `answer-finder` moves every answer finder call, the word `refuter` moves every refuter call, and the word `verifier` moves every verifier call. The word `judge` never moves the refuter.
