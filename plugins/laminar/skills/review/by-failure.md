# The review by failure

Read this file only where `<skill>/SKILL.md` sends you here. It takes the place of every step of that file. This review asks small questions about each abstraction, heading and rule, joins the answers of each failure by script, and reports each failure with its place and no fix. It is an alpha for design documents.

Contents: Which request takes this review · The source · The run folder · How every command ends · How a stage is asked · Step 1, Extract · Step 2, Plan the question calls · The cost check, before step 3 · Step 3, Ask the questions · Step 4, Decide the results and write the report · The models

**You run the steps below in order, with 1 cost check before the first question, and decide nothing else.** At the cost check the user decides and you pass the answer on. You choose the source and the run folder. The scripts read the source, build every abstraction, every id and every message, decide pass, finding or question from the answers, and write the report. The agents answer only the small questions that need reading.

**Say what you are reviewing in 1 short line before you start.** One line such as `Reviewing docs/architecture.md of the orders service by failure.` is the whole of it.

A writer who asks how to write or change a document, before any review, needs the skill `abstraction-guide` of this plugin, not this review. That guide gives the rules that this review checks, each with its reason.

To answer a question about how this review works or what a file of the run holds, read `<skill>/by-failure-reference.md`. It also gives the form of `findings.json` and of the file of decided findings, and what a narrowing does. For the form of an abstractions file, read `<skill>/abstraction-model.md`. A running review never needs either file.

## Which request takes this review

| The user | What you run |
|---|---|
| asks to review 1 Markdown document or a text in the request, and no code, in any words, such as *review this document* or *is Stock Keeper a good name for this part* | all steps below |
| asks for a review by failure, or names `abstraction-review`, the former name of this review, of an abstractions file or code | all steps below |
| asks of a document whether 1 decision is made in several places, whether a described flow sends 1 request for each item, or whether a text shows details that belong inside | all steps below |
| asks whether the name of a skill says what the skill does | all steps below, with the `SKILL.md` of that skill as the document, and `--checks PF` in the plan |
| names 1 failure of the list below to look for in a document, a text or a skill, such as Prediction Failure in this document | all steps below, with the marker of that failure in the plan, such as `--checks PF` |
| says by failure and names 1 failure of the list below, of code | all steps below, with the marker of that failure in the plan |
| names a folder of own checks | all steps below, with `--checks-folder "<folder>"` in the plan |

This review has checks for 6 failures, and `--checks` takes only their markers: `FF` Fail Fast, `IM` Incomplete Mental Model, `LD` Leaked Details, `LI` Looped I/O, `PF` Prediction Failure and `UP` Unnamed Part Failure. Where the user names another failure, the judges answer it: review code by `<skill>/SKILL.md`, and a document or a text by `<skill>/document-source.md`.

3 kinds of request are no review by failure:

- A document or a text where the user asks for the judges, as `<skill>/SKILL.md` describes, runs by `<skill>/document-source.md`.
- An abstractions file where the user does not say by failure, and a folder of documents, run by `<skill>/document-source.md` too. This review takes 1 document at a time, so where the user asks for a folder by failure, say this and ask which document to review.
- Code where the user does not say by failure runs by `<skill>/SKILL.md`, also where the request names a failure, such as *check this branch for Prediction Failure*.

## The source

The review takes 1 source, in 1 of the forms below. Choose the form from the request, and never write a source file of your own.

| Source | The options of the extract command |
|---|---|
| a Markdown document, such as an architecture document the user names by its path | `--document "<file>"` |
| text in the request itself, such as a name with its content or a pasted paragraph | `--text -`, with `--title "<name>"` where the user gives a name |
| an abstractions file, in the form of `<skill>/abstraction-model.md` | `--abstractions "<file>"` |
| code, such as a branch, a pull request, a commit, files or a folder | `--repo "<target>"` with `--range "<range>"`, `--files <path ...>` or both, chosen by the section `## The 3 placeholders` of `<skill>/SKILL.md`, which you follow unchanged |

A document that holds code blocks is still a document. Where the document is no Markdown file, say that the review reads only Markdown, and ask for the text. Where the text is only code, ask the user for the file or the branch that holds it, and review that by `<skill>/SKILL.md`.

Where the request holds no source, stop and list the forms to the user. The script also stops with the same list where the command gets no source or an empty text.

## The run folder

`<run>` is the absolute path of the run folder. Choose it before the first command, and pass it with `--run` in every command. Where the user names a run folder, use that folder. Else use a new folder, with a name that does not exist yet, inside the first of these that the session has:

1. the scratch folder that Claude Code names to this session (the scratchpad directory);
2. a folder that the user added to this session (`/add-dir` or `--add-dir`), outside the git working tree of the source.

Where the session has neither, ask the user to add a folder outside the git working tree of the source, and give the exact command: `/add-dir <folder>`, or `--add-dir <folder>` on the command line of a headless run (`claude -p`). Run no command before the folder is added. The workflow loads the stage files from `<run>`, and it can load them only from a folder that the session may read. The folder that the first command makes where `--run` is left out is no such folder.

The first command makes the folder and prints its absolute path after `run folder:`. It refuses a folder inside the git working tree of the source, because the review never writes into the reviewed tree. It also refuses a folder that holds files and no earlier run of this review, and a folder that holds the source, because the review could write over a file of the user. Then choose a new folder, and never delete or move a file to make room.

## How every command ends

Run each command alone in 1 shell call (`Bash`). Each command prints its own lines and then ends with 1 line, `RESULT ` and a JSON object. The object holds `step`, `runFolder` and `files`, the files the command wrote relative to the run folder, and the details of its step, such as counts and dollars. It never holds a message or an answer. The command exits with 0 where it ran, with 2 on a usage error, where it also prints the usage, and with 1 on a stop.

Where a command exits with 1 or 2, show its error line to the user and stop, except where a step below says what to ask: run no later step, and write no file in its place.

## How a stage is asked

The agents run in stages. The text stages of a document come first, and they ask what its sentences, lists and tables say. The question stages of the checks come after the cost check. A command writes the calls of 1 stage to 1 or more stage files, and 1 workflow asks every stage. Where a `RESULT` object holds `workflow` and `workflowArgs`, a stage is open. Ask it in 2 moves:

1. Start the workflow with `workflowArgs` as its arguments, unchanged. In Claude Code, call the Workflow tool with the name of the plugin before the workflow name (`Workflow({ name: "laminar:<workflow>", args: <workflowArgs> })`).
2. When the workflow ends, pass the path of its output file to the command that the step names, with `--return "<output file>"`. In Claude Code, the Workflow call names the output file of its task. The script reads the answers from that file, so do not read it, copy it or type an answer.

Where the workflow answers that a stage file could not be loaded because the session may not read it, do not start it again yet, because it would fail in the same way. Ask the user to add the run folder to the session, with the exact command `/add-dir <run>`, or `--add-dir <run>` for a headless run. Then ask the same stage again with the same arguments.

Where a workflow call fails in another way or its output file holds no return, start it again once with the same arguments. Where it fails again, show the error to the user and stop.

## Step 1, Extract

```bash
node "<skill>/scripts/runReview.mjs" extract --by-failure --run "<run>" --document "<file>"
```

For text in the request, pass the text on standard input, by a heredoc with a quoted delimiter, so the shell changes nothing in it. Copy the text as the user gave it, and add the name with `--title` only where the user gives one. In *is Stock Keeper a good name for a part that reserves the stock of an order and mails the customer?* the name is `Stock Keeper`, and the text is what the part does. Where the text holds a line that equals the delimiter, choose another delimiter.

```bash
node "<skill>/scripts/runReview.mjs" extract --by-failure --run "<run>" --text - --title "<name>" <<'REQUEST_TEXT'
<the text of the request>
REQUEST_TEXT
```

For an abstractions file or code, pass its options of the table in the same way. No agent is asked, so go on with step 2 as soon as the command ends.

For a document or a text in the request, the command prints `run folder:`, and the calls and the dollars of the 3 text stages. The second and the third stage can ask fewer calls than that. A call with no answer or with an answer of a wrong form is asked again, so the total line also gives the most dollars. Tell the user both amounts in 1 line, and go on without a question. Where the command prints a line that starts with `warning:`, the document is long and costs more than a usual one: show the user that line before you start the first text stage.

Where the `RESULT` object holds `workflow`, a text stage is open: ask it, and pass its return:

```bash
node "<skill>/scripts/runReview.mjs" extract --by-failure --run "<run>" --return "<output file>"
```

While the `RESULT` object holds `workflow`, a text stage is open: ask it, and run the same command on the new output file. This can be the next text stage, or the same stage again for calls that are still open. When the object holds no `workflow`, the abstractions are built. Where the first command opened no text stage, run the command once with no `--return`, and it builds them. Where you lost the arguments of the open stage, the command with no `--return` names them again. The command stops where the document changed after the first command, and the review then starts again with a new run folder.

**Then show the user what the review found in the document.** The command prints the path after `found:`. Read that file, `<run>/found.md`, and show 3 things: its full path, as the file to read and to comment on; its first line, which counts the abstractions and the relations; and its list under `NOT READ`, which names the lines that no check sees. Do not ask a question here, and go on to step 2. The user can answer at the cost check. Where the user says there that the review read the document wrong, do not start the questions: the user changes the text, and the review starts again at step 1 with a new run folder. An abstractions file and code give no `found.md`.

## Step 2, Plan the question calls

```bash
node "<skill>/scripts/runReview.mjs" plan --run "<run>"
```

The plan matches each check to the abstractions it can ask about, and leaves out the abstractions that a narrowing of the project names. On code, it asks no check of Prediction Failure unless `--checks` names it, because the review by `<skill>/SKILL.md` judges a name in code. For code, the command also writes `coverage.md`: show the user its counts in 1 line, and show each line that the command prints with `left out:` at its start, because no check sees what they name. It counts the calls of every stage, estimates their cost, and starts nothing. A stage of more than 500 calls runs in several workflows, 1 after the other, and its cost line says in how many.

Where the user asks to review only some checks or only some parts of the source, add the option for each, with its values joined by commas. `--checks` takes check ids, such as `PF/misleadingName`, and the marker of a failure, such as `PF`, for all checks of that failure. `--under` takes abstraction ids, and keeps each abstraction that has 1 of these ids or stands under it, such as `document:/order-service` for a section and all that stands in it. The plan stops where no abstraction stands under a given id, and its error line lists ids of the run. The results of a second part replace `report.md` and `findings.json` of the first part in the same run folder, so show the report of each part before you plan the next one. Pass `--checks-folder "<folder>"` only where the user names a folder of own checks, and never a folder of the reviewed project, because each script in it is code that the command runs. Use no other option of `plan`, because the others are for the maintainers of the checks.

A folder of own checks needs 3 things, and it needs nothing of the plugin beside it:

- 1 script for each failure, named by its marker of 2 capital letters, such as `SU.mjs`. The files that it imports stand in subfolders.
- `Failures.mjs` with the name of each failure whose marker is new, such as `export const Failures = { SU: "Price Without Unit" };`.
- 1 agent file for each question, in `.claude/agents/` of the folder where the command runs, named `ab-arm-<name of the folder>-<question id>-<question>.md`. Claude Code reads agent files at the start of a session, so the user starts a new session after a new agent file.

Only a copy of the checks folder of this plugin also needs the folder `scripts` of the skill `review` beside it, because the shipped scripts import from it. Where something is missing, the plan stops and names it, so show that line to the user. The form of a script stands in `<skill>/by-failure-reference.md`.

## The cost check, before step 3

The `RESULT` object of the plan holds `calls`, the question calls of the whole run, and `dollars`, their list price. The stages can ask fewer calls, because the answers leave some questions out. They can also ask more, because a call with no answer or with an answer of a wrong form is asked again. Where the plan was made again in a run folder that holds answers, `calls` and `dollars` count only the calls that are left. `mostCalls` and `mostDollars` are the most that the scripts can ask. The printed lines give the same cost for each stage, with the 3 text stages, which already ran.

Where `calls` is 0, there is no question to ask: skip step 3, and go on to step 4.

Else show the user, in 1 short list, the expected calls and dollars of the question stages and the most calls and dollars, with the path of `found.md` where the run has one, and ask whether to start (`AskUserQuestion`). The calls are paid, so never start them without a yes from the user. Ask this 1 time for the whole run, and not again before each stage. Where the user says no, stop: the run folder keeps every file, so a later session can run the plan again with `--checks` or `--under` and ask again. Where the user asks for a narrower run, run the plan again in the same run folder with the options, and ask again on its new cost.

## Step 3, Ask the questions

After the yes of the user, open the first stage. The option `--approved` records this yes, so never pass it without one.

```bash
node "<skill>/scripts/runReview.mjs" next --run "<run>" --approved
```

Then ask the open stage, as the section on stages says, and pass its return:

```bash
node "<skill>/scripts/runReview.mjs" next --run "<run>" --return "<output file>"
```

The command checks the form of each answer, saves it, and opens the next stage. The workflow asks a call that returns nothing 1 time more. The command opens the same stage again 1 time for the calls whose answer is out of its form, or that a stopped workflow did not ask. A stage of more than 500 calls opens again after each workflow until no call of it is left, and the yes of the user covers every one of these workflows. Repeat the 2 moves until the `RESULT` object holds `"done": true`. Where you lost the arguments of the open stage, such as in a new session, run `next --run "<run>"` with no other option, and it names them again.

## Step 4, Decide the results and write the report

```bash
node "<skill>/scripts/runReview.mjs" results --run "<run>"
```

The results step decides for each check on each abstraction by script, from the saved answers: pass, a finding, or a question to the writer. A check with a step that has no answer is not judged, and never a pass. The step writes 3 files into the run folder: `results.json`, which holds every result with the answers behind it, `report.md` for a reader, and `findings.json` for a process. `report.md` and `findings.json` hold the same findings, each with its failure, its abstraction path, its check id, its why and its source lines. They hold the questions to the writer apart, under `## To consider` and under `considerations`, each with its question in place of the why. The report is for the writer of the document, so it is short. It puts the findings in the order of what to look at first, and says the problem before the name of the failure. It cuts each quote to the sentences that the finding rests on, and prints 2 checks on the same problem and the same lines as 1 entry. It leaves out each section that is empty, and its last line names the checks that ran and the count of the places that were not read. Neither file holds a fix. The step also adds the coverage and the stage costs to `found.md`, where the run has one.

Where the user or the calling session names a file of decided findings, add `--decided "<file>"` to the command. The report then prints each finding that the file answers in a section of its own, with the decision.

**Then read `<run>/report.md` and show it in the conversation.** Where the report lists checks as not judged, say so beside the findings, because the review did not answer them. Offer to ask them again, such as after a usage limit: run the plan again in the same run folder with the same options, show its new cost, which counts only the calls that are left, and after a yes go on with step 3. Every answer that the run holds is kept. Name `<run>/findings.json` beside it for a process that reads the findings. Where you pass a finding on, carry the failure, the abstraction path, the check id and the why word for word from `findings.json`, because a paraphrase drops what the finding names. The review gives no fix, so a change you propose after the report is your own and is never part of a finding. A decided finding is no open finding, so do not pass it on as one. A question under `## To consider` is no finding, because the text does not settle it. Pass it on as a question to the writer, word for word, with its abstraction path and its check id, and never as a failure or a change to make.

**Never start an agent of your own and never write a file that the steps above do not name.** A finding loses its source lines at every hop.

## The models

Every call names its own model and effort, and the scripts write both into the stage files. Pass no model of your own.
