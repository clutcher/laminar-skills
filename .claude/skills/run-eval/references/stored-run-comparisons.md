# The comparisons of the stored runs

Contents: 1. When to run them · 2. The stored folders · 3. The proof of the code review · 4. The small questions · 5. A new baseline · 6. The extraction · 7. The truth checks · 8. The sample of the packages

## 1. When to run them

Run the command of section 3 before and after a change to a script or a workflow of the review, where the change must keep what an agent reads and what a report says. Run 1 row of it while you work on that part. Run the commands of section 4 after a change of the engine, of a question or of the report by failure. No command makes a model call.

## 2. The stored folders

The stored runs stand outside this repository, in the evidence folder of the person who runs the session. No tracked file holds a full path to them: the proof of section 3 finds the file that names each folder, and every other command takes its folder as an argument.

- The suite runs: 1 folder for each case of a stored review suite, such as `<suite>/run/runs/rep-1`. The transcripts of the suite stand beside them.
- The document runs: stored runs of the review of any abstraction on documents, each in `<name>/run`, with `<name>/source`.
- The code runs: stored runs of the same review on code, each in `<name>/run`. `origins.json` in their folder lists where each run came from. A path there can name a private project, so never copy it into a tracked file.
- The baselines: what each command wrote with the code before a change.

## 3. The proof of the code review

`prove-code-review.mjs` runs the 4 commands of the code review on every stored run, with the stored answers in the place of the agents, and compares each message, each report and each number with what the review before the move of the engine wrote. The expected side is always a stored text.

```bash
node .claude/skills/run-eval/scripts/prove-code-review.mjs --out <new folder> --sample
node .claude/skills/run-eval/scripts/prove-code-review.mjs --out <new folder>
```

- `--folders` names a JSON file with the path of each stored folder. Without it the command takes `tmp/laminar-evidence/proof-folders.json` in the nearest folder above the repository. The command stops, names each missing one and says what it holds. The suite read its repositories from a folder outside the evidence, so bring that folder back first where it was cleaned.
- `--sample` proves the rows on the sample of section 8 in about 1 minute, so run it first.
- `--row <name,...>` runs single rows, and `--runs <text>` only the runs whose name holds the text.
- `--plant` plants 1 fault in each row, and fails where a row stays green. Run it after a change of the command.
- `--plugin <folder>` proves the plugin of another tree.

The command prints 1 line for each row, with how many are equal, and each difference under it. A difference that the plan of the move names is counted as known, from `scripts/proof/KnownDifferences.mjs`, and every other one fails the row. The version of the plugin in `review.sarif` is counted as known too, so a move of the version keeps the row green. A row that compared nothing fails too. All differences stand in `differences.json` of the new folder. The row `parity` runs the test of each thing that the former skill `abstraction-review` could do, and 3 pairs of runs in which that skill and `review --by-failure` get the same input and the same answers.

The proof shows that the messages, the settling and the reports are equal under the stored answers. It does not show what an agent answers, and an equal message is no measure of the quality of a review.

## 4. The small questions

`compare-engine.mjs` writes into a new folder `--out`, which must be empty. It compares the content of the files, and the path of a run folder does not count. It prints each file that differs under the name of its run, and 1 summary line with the counts. It exits with 1 where a file differs, a run fails or no file was compared, and with 2 on a wrong argument. With `--baseline` it compares with that folder, and without it with the stored runs.

```bash
node .claude/skills/run-eval/scripts/compare-engine.mjs --stored <document runs> --baseline <baseline>/engine-documents --out <new folder>
node .claude/skills/run-eval/scripts/compare-engine.mjs --stored <code runs> --baseline <baseline>/engine-code --out <new folder>
```

`compare-engine.mjs` builds the calls of the review of any abstraction from each stored run and its answers, and writes its report. It compares the text of each call and the report. Without `--baseline` it compares only the calls that have a stored answer, and it counts the others. A stored abstractions file of version 4 is converted to version 5 and its enrichments file in the copy that the command reads, by `scripts/version-5/convert-stored-run.mjs`. Where the expected `results.json` holds the version 4, the command converts the replayed one back by `scripts/version-5/convert-stored-results.mjs` and compares that. The command line of `convert-stored-run.mjs` also converts the `plan.json`, the `results.json` and the call records under `answers/` of a run folder. It leaves the records of the text stages as they are.

## 5. A new baseline

Run the command without `--baseline` and with the new baseline folder as `--out`. It then prints every file that differs from the stored runs, so read that list and keep it. A difference from the stored runs comes from a change of the code after the runs. Write a new baseline only with the code before the change that you want to prove.

A baseline of `engine-code` that is older than the reasons under `## Not judged` differs in `report.md` by 3 wanted texts and by no other line, in 258 reports of the stored code runs:

- A line under `## Not judged` ends with its reason, such as `: an answer is missing.`
- The run line writes `<n> sources` where it listed the files of more than 3 sources.
- The line `No check ran` also says which judge was not asked, and why.

Write the new baseline of these reports after the change that brings these texts has landed, with `node .claude/skills/run-eval/scripts/compare-engine.mjs --stored <code runs> --out <new baseline>/engine-code`. The command compares with the stored runs then, so it exits with 1.

## 6. The extraction

The replay of section 4 starts from a stored abstractions file, so a fault in the step that writes this file stays hidden there. `compare-extraction.mjs` runs that step again on the document runs, from the outline, the answers of the text questions and the source of each. It compares the abstractions file, the enrichments file, the coverage files and `found.md`. The abstractions of a run on code are compared by the row `by-failure` of section 3.

```bash
node .claude/skills/run-eval/scripts/compare-extraction.mjs --stored <document runs> --baseline <baseline>/engine-extraction/documents --out <new folder>
```

## 7. The truth checks

The truth check reads the `abstractions.json` of a run, with `run-facts.json` and `enrichments.json` beside it, and names what is untrue in its places and its tree of enclosing abstractions. It reads the copies of the sources under `source/` beside the file and checks that each name stands where `namePlace` points, that each source is named by a place and listed once, that the listing of the folders holds 1 line for each folder and file, and that the scale and the mark of a file of functions fit the line of the name. A run holds these copies since the release after 0.80.2, and the script says in 1 line where a folder holds none. Where the conversion had no code graph to read the files by, a source has no line count and no copy, and the script says for how many sources. It lists as a known exception a name that no line holds as written, a name on the line above and, in a patch, lines past the known text and a type with no known lines. It sees no fault that leaves each name in its line: lines of a thing cut or moved around the name, a later line of the thing that uses the name, another line of a copy, a further place in a listed source, a class moved to another listed file that holds its name, or a scale of another rung that is a rung. It names what is untrue apart from the known exceptions of the languages and from the lines of a type that the change only mentions, which it lists and does not compare:

It also checks the marks of each record: the test role against the path of the file, the rank of a system, the mark of a missing test runner, the mark of a whole file against the whole files of the run, the left out outer type, the body that a shape does not give against the methods in the lines of a type, and the count of phase marks against the lines of the method. Where `shape-model.json`, `input/shape-model.json` or `code-graph.json` stands beside the file, it compares the marks with it: the mark of a body and the test role with the shape model, and the test role, the boundary rank, the mark of a test runner and the counts of steps and members with the code graph. Where neither stands there, it lists as known a type of a shape with no method body where the whole file marks no type, as a run of an earlier release does. With nothing to compare with beside the file, it sees no fault of a mark that leaves another true value open: a test, a helper and a hook for each other, a rank of a module, a domain model, an implementation or an entry for each other or left out, a wrong count of steps, a mark of a whole folder, a lost mark of a whole type, a lost outer type, a lost mark of a test runner, a shape that lost the mark of each type with no method body, and a method with a body that says it has none where it has 1 line and stands outside the tree. With the files beside it, a mark of a whole folder or file, a lost outer type and the count of phase marks of a thing that the code graph does not hold stay unseen.

It checks the links beside the lines too: that no context abstraction is judged, that a system has no enclosing abstraction, that a folder stands right in the folder that encloses it and names one where a folder of the file stands above it and no system between them, that no folder stands 2 times, that no context file stands beside the file of functions of its path, that a thing that a folder encloses lies under it, that a context folder or file is named by its path, that a shown name holds the name, and that no shown name and no listed-under id stands where the link gives it. It sees no link fault that leaves each of these true: a class, method or context type that holds the lines and is named as the enclosing abstraction but is not the innermost one, a folder that holds the file and is named so but is not the one the tree names, a lost link of a type to its class or file, which it only lists and counts, a lost link of a thing to a context file or a context type, a listed-under id of another judged abstraction, a wrong shown name that holds the name, and the order of the list, which no script of the code review reads. 

```bash
node .claude/skills/run-eval/scripts/truth-check.mjs <abstractions.json of a run>...
```

Add `--before-enclosing-ids` for a file that the review wrote before it gave enclosing abstraction ids, so no missing one is reported.

Only a folder, a system and a context abstraction may lack the id of an enclosing abstraction. A class without one, and a thing with no scale such as a section of a document, is listed and counted in the last line, a method or a variable without one is an untruth, and so is an abstraction that `judgedOrder` of `run-facts.json` holds no entry for or judges 2 times; a context abstraction is never judged.

The truth check of the enrichments reads a run folder and checks each item of `enrichments.json` against the abstractions and the lines that it names:

```bash
node .claude/skills/run-eval/scripts/enrichment-truths.mjs <run folder>...
```

## 8. The sample of the packages

The packages that move the code review onto the new engine test against 26 runs in the final form of their 3 files. Make them again with 1 command, which asks no model and takes about 1 minute:

```
node .claude/skills/run-eval/scripts/make-pass-sample.mjs --evidence <stored evidence> --present <copy of this repository from before the move of the code review onto the new engine> --trials <folder of the trial scripts> --planted <planted runs> --shape-runs <shape runs of 1 design> --out <new folder>
```

Each folder of the sample holds these:

- `today/` is the run folder that the review before the move wrote, with its messages, reports, returns and cost plans. It is the expected side.
- `calls.json` lists each call with its file, its message and its answer. `<run>` stands for the run folder.
- `run/` holds `abstractions.json`, `enrichments.json`, `run-facts.json`, `prepare.json` with 2 keys, and the sources.
- `repository/` is a copy of the reviewed tree where the run read one, and `decided-run/` is the older folder that a decided review belongs to.

`sample.json` says what each run shows and lists its faults. A fault is a value of an item that cannot be made again from the enrichments, a number of a judge call that differs, or a file that its form check refuses. The answers of a planted run show the way of a call and no judgment.
