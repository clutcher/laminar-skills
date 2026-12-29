# The runs of the review by failure

Contents: 1. The version under test · 2. The input of a run · 3. The start of a run · 4. The grade · 5. 1 step alone, and 2 forms · 6. The measures at $0 · 7. The cost · 8. A real document · 9. The cases of the code review

The cases of the review by failure stand under `plugins/laminar/evals/abstraction-review/`, 1 eval document each. Their `README.md` gives the form of the case files, and its sections *How a paid run starts* and *How a run is graded* hold the steps and the grade rules that this file does not repeat. `<review>` stands below for `node plugins/laminar/skills/review/scripts/runReview.mjs`.

## 1. The version under test

`node .claude/skills/run-eval/scripts/freeze-version.mjs --into <new folder outside every git tree> --commit <rev> [--patch <file>]` copies the plugin at 1 commit, or with `--tree` the working tree, and writes its hash into `version.json`. An edit during the run then changes nothing. The copy leaves out `evals/`, so no agent can reach an expected line.

## 2. The input of a run

- Where the case folder holds a frozen `abstractions.json`, the run reads it and asks only the checks. `node .claude/skills/run-eval/scripts/check-frozen-abstractions.mjs --cases plugins/laminar/evals/abstraction-review` names each case that holds none.
- Else the run reads the document fresh. A result that changes between 2 such runs can come from the reading and not from the question, so the report says which input the run had.
- 2 forms of a question are always compared on the same stored abstractions. Where a case holds no frozen file, copy its folder outside the repository without opening `held-out.md`, and put the `abstractions.json` and the `enrichments.json` of 1 stored run into the copy.

## 3. The start of a run

`node .claude/skills/run-eval/scripts/run-headless.mjs --run-root <folder outside every git tree> --version <frozen folder> --case <case folder> --repeats 3 --session-dollars <$> --round-dollars <$>` runs each case, with `--case` once for each. `--checks` limits the checks, `--at-once` sets the runs side by side, and `--help` lists the other options. Add `--estimate-only` first, and state the estimate by `SKILL.md`, section 8. The estimate it prints is a bound from the session stop, and gives the measured mean of a session after the first ones.

- Each run is a fresh session with no conversation behind it, in a folder with a neutral name, because an agent that has read an expected answer, or a path that names the case, measures nothing.
- A second call on the same run root skips the finished runs. A run root keeps 1 version and 1 set of checks, so each form gets its own.
- Where you start a session by hand, such as for 1 step alone, follow *How a paid run starts* of the `README.md` of the cases. Add `--plugin-dir` with the folder `plugins/laminar` of the frozen copy, because the installed plugin can be another version, add `Monitor` to the denied tools, and set a time limit, because a session once waited on its own waiting tool and never ended.

## 4. The grade

`node plugins/laminar/evals/grade-document.mjs <case> <run folder> --transcripts <workflow transcript folder> ...` grades a run at $0, with 1 transcript folder for each workflow call of the run. It prints each expected and forbidden line outside the held-out part, the results with no line as `UNLISTED`, and the held-out lines only as counts. Never use `--show-held-out` while you work on a question. An `UNLISTED` line can still name a held-out part, so somebody who writes a question reads the sums below and not this output.

`node .claude/skills/run-eval/scripts/sum-repeats.mjs --run-root <run root>` grades every finished run and sums them for each check, in counts alone: the planted lines found and the clean lines hit in each repeat, the unlisted results, and how many repeats agree. Do not compare 2 forms where it prints a `NOTE` on too few runs.

Judge the unlisted results by `blind-judge.md` before you say anything on the quality of a run.

## 5. 1 step alone, and 2 forms

To grade 1 step alone, plan it with `<review> plan --run <run folder> --only <check id>/<step> --answers <answers file>`, run it as above, and grade it with `node .claude/skills/run-eval/scripts/grade-step.mjs --run <run folder> --step <check id>/<step> --answers <expected answers file>`. A person reads the free text of an answer.

To compare 2 forms of a question, give each form its own frozen copy, by `.claude/skills/test-agent-wording/references/question-agents.md`. Such a copy holds its changed agents and scripts of failures, so it needs neither the option `--checks-folder` nor an agent file under `.claude/agents/`.

## 6. The measures at $0

- `node .claude/skills/run-eval/scripts/extraction-measure.mjs --case <case folder> --abstractions <abstractions.json> [--abstractions <second> --abstractions <third>]` gives the recall by name and by lines of `expected-abstractions.md`, the abstractions with no expected match, the rules that stand on the wrong abstraction, the recall of the relations and, with 3 files, the stability of ids and spans.
- `node .claude/skills/run-eval/scripts/flip-measure.mjs --document <name> --results <run 1> --results <run 2> --results <run 3>` reads the `results.json` of 3 runs of 1 document. It writes the pairs whose result differs and, as step flips, each closed field of a step that differs, so a flip has an address. It exits with 1 on a flip or a step flip.

## 7. The cost

`grade-document.mjs --transcripts` reads the stage of each call from its label, `<question id> <abstraction id>` or `<question id> <text group>`, takes the later stage where 1 question is asked in 2 stages, such as `IM9`, and prices it by `plugins/laminar/skills/review/scripts/ask/TokenPrices.mjs`, with every cache write at the 5-minute price. It prints the planned cost of each stage beside the measured cost, the total, and the cost per planted failure kept, which is the measure of OKR-6. Where the total passes 2 times the plan, it prints a `STOP` line and exits with 1, and the runs stop until the person who pays approves a new estimate. The session that starts the workflows costs money too, and only the last result of its log holds that sum. Record the measured cost per stage in the ticket of the run.

## 8. A real document

A real document of a client shows what no eval document shows, so read one early in the work on a check. Run it with `run-headless.mjs --private --document <file>`, which lets only you read the files, keeps every output in the run root and saves no session. Keep the verdicts there too. A report in this repository holds the counts and the kind of each cause, and no word of the document, by `.claude/rules/projects.md`. A result on such a document never becomes a case, a clause or an example.

Read its findings and its questions to the writer 1 by 1, because a grader has no line for them. An Opus subagent that shaped no question reads them, the kind `evalCases` of `.claude/rules/session-work.md`, section 1:

1. Read the document first, and write down the problems that a careful reader meets in it, before you open the report.
2. Give each result 1 verdict by the book. It is right where the book calls it a failure and the document shows it, arguable where the book leaves the case open, and wrong where the book calls it no failure or the document was read wrong. A question to the writer is wrong where the document already answers it. That the software works, that it is only a name or only structure, or that an author would leave it is never a reason for a verdict, because names and structure are what the book judges: each later reader pays for them. Write beside a right result what it costs that reader, and let this note change no verdict.
3. Write for each result a row in `findings-read.md` of the run root: number, check, place, verdict, wrong or not, the reason in 1 sentence and, for a wrong one, its 1 main cause.
4. Name the cause by the first step that goes wrong, as in step 1 of the skill `improve-question`: the reading of the source, a script, a question by its id, or a ruling that lets the result through.
5. List the problems of point 1 that no result names, each with its kind: never asked, or asked and passed.

Report for each document the right, arguable and wrong results, then the causes with their counts, the largest first. Say that the verdicts are those of 1 reader, show the person a few of each check before they count, and let the author or the person who runs the session comment on them.

Such a document is read for causes and never tuned on. A cause becomes work only where it also shows on an eval case or a list with a known verdict, or on a new one written fresh, and the change is measured there. The next run on the real document only shows whether the cause is gone, and chooses no form.

## 9. The cases of the code review

The cases under `plugins/laminar/evals/review/` also test the questions of `PF/misleadingName`, `PF/misplacedInnerPart` and `UP/detailsAmongParts` on code. Their `README.md` says, in the section *The cases as cases of the small questions*, which lines count, how the 2 halves are made and how a line is graded.

1. `node .claude/skills/run-eval/scripts/count-code-cases.mjs` counts the lines by half, failure, scale and expectation, at $0. With `--run-root` of a prepared round it also counts the lines that the plan asks about, and gives the longest message.
2. Freeze the version by section 1. Then `node .claude/skills/run-eval/scripts/run-headless.mjs --run-root <folder outside every git tree> --version <frozen folder> --code-cases tuning --session-dollars <$> --round-dollars <$> --prepare-only` builds each case, runs the free steps of both reviews on it, and prints the calls and the planned dollars at $0. State this number as the estimate, and add the cost of the sessions. `--code-cases confirming` takes the other half, and `--case <case folder>` takes 1 case.
3. The same command without `--prepare-only` asks the questions. The cases share sessions, up to the largest number of calls of 1 stage, because a session for each small case costs more than its questions. Each case keeps its own run folder, its own plan and its own answers, and no agent sees the name of a case. `next-of-shared-runs.mjs` gives each run its answers by the hash of the call; the session runs it, and you never do.
4. `node .claude/skills/run-eval/scripts/sum-repeats.mjs --run-root <run root>` sums the repeats in counts. `--code-lines` also prints each line of the tuning half. Use `--show-confirming` only after the work on a question is done.

A run asks only about the abstractions that the case lines name, and the others are context, because every other question costs money and no line grades its answer. `--whole-cases` asks about every abstraction that the change touches, as a real use does, and shows the unlisted findings.
