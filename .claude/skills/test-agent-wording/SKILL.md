---
name: test-agent-wording
description: The A/B test of a change to the wording of a review agent body or of a question agent of the review by failure, or to its model, effort or tools, or to a default of model or effort in the list of the agents of the review, from the diagnosis of a miss to the record that the commit gate reads. Use before you change an agent file under plugins/laminar/agents/review/ or plugins/laminar/agents/abstraction-review/, before you change agents-of-the-review.json, when the refuter or the verifier misses an expected finding or keeps a forbidden one, and before a commit of such a change. For a miss of a judge or a question, start with improve-question.
---

# The wording test of an agent body

Contents: 1. When this skill applies · 2. First the diagnosis · 3. The arms · 4. The controls · 5. The verify stage · 6. The reading · 7. The record · 8. Where each result goes · 9. Spending · 10. A writer A/B

Every change that can change what a judge, the refuter or the verifier returns is measured before it ships, as an A/B on 1 expected line: the current body against the new body, on the same input. A small change of wording moves a judge on a borderline expected line as much as a new rule, and only a measured A/B shows which way.

A wording with no measured effect may still ship where it brings a body in line with the book and the glossary; it keeps its controls and its record.

## 1. When this skill applies

This skill applies to a change of the body, the model, the effort, the tools or `omitClaudeMd` of an agent file under `plugins/laminar/agents/review/` or of a question agent under `plugins/laminar/agents/abstraction-review/`, which holds its question, and to a change of `model` or `effort` in `plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json`. The commit gate hashes the body, the model, the effort, the tools and `omitClaudeMd`, so a change of any of them needs a test, and only a change of the name or the description needs none. A change of a shared block or a ruled sentence reaches every judge type, so its controls hold every judge type. A suite pair of 1 rep is not enough for a model change of a judge; it needs 12 calls per arm on its expected lines, because the 1-rep pair eval-0750 and eval-h750 held for prevention, while the A/B at 12 calls per arm dropped `ParcelHandling` from 12 to 8 of 12. The rules of the text stand in `.claude/rules/agent-bodies.md`, `prose.md` and `authority.md`.

A question agent has another diagnosis, harness and gate than sections 2 to 5 give: read `references/question-agents.md` first. The skill `improve-question` gives the order of a whole round, for a question and for a judge.

## 2. First the diagnosis

Where a stage misses a finding or keeps a wrong one, take the model and the effort of that stage as the first suspects, beside the text. Rerun the miss with the effort of that stage 1 setting higher, through the `effort` argument of the Workflow tool call, which stands beside `stageFiles`: `judge` for a miss by a judge or a finding a judge raised on a wrong reading, `refuter` for a false finding the refuter did not refute, and `verifier` for a false finding the verifier kept after a refutation. The effort an arm may take is set by `effortArms` of the maintainer settings, `.claude/maintainer-settings.json` with your local settings over it: how many settings above its default an Opus arm may go, and whether an Opus arm or a Sonnet arm may run at high. A Sonnet arm at high is compared on wall time, new tokens and dollars as well as on findings.

The rerun is a diagnosis, and the wording comes first for every stage. Where the rerun fixes the miss, look first for the phrase that pulls the stage the wrong way, and fix the text. A default moves only where no change of wording fixes the miss and the A/B shows that the higher effort does. Where the rerun does not fix the miss, the miss is in the text. For a miss on a general question of the book, first read the stored answer of the judge and write in 1 sentence where it went wrong on that question. Then change only how the body asks the question or the order in which the judge writes its answer, and look first for a phrase that pulls the judge the wrong way, because removing a phrase has fixed more misses here than adding one. Never add a clause for the shape that was missed, also not in a draft arm outside this repository. Where the question alone does not catch the shape, the case stays a known gap.

Class a case that passes below 3 of 3 over 3 suites of 1 version by its cause before you change any wording: a gap in a rule or a wording that pulls the wrong way, the reading rule of the verifier, a case that is ambiguous by design, or variance of the judge on a clear case. Only the first 2 causes are fixed by wording.

## 3. The arms

An A/B counts as proof only where every arm runs as production runs. This harness is called F4a:

- Each arm is a real agent type that the Workflow tool spawns: a calibration copy of the old body and a copy of the new body, each as a project agent type under `.claude/agents/`. Add the installed plugin agent as a third arm where it helps the calibration; it must match the old copy within 3 calls of 12, and a larger gap makes the harness suspect.
- Each arm gets the exact judge message of the case, taken from a stored run, with the production schema, model and the effort of the frontmatter.
- Copy the input of each arm to neutral paths of the same shape, interleave the arms, keep the order of lines the judge already saw, and add new context after it. A judge moves on the order of its lines and on the folder path in its message.
- Start the operator of each A/B from a new folder outside every git working tree whose path names neither the plugin, the project nor the case, as the one-shot harness does, and give it the batch folder with `--add-dir`, because Claude Code puts the git status and the recent commit titles of the start folder into the first message of every subagent, a judge with `omitClaudeMd` too, and those titles can name the case under test and change between 2 runs that the harness counts as equal. Start the operator also with no MCP server of the user loaded, by `--strict-mcp-config` with an empty `--mcp-config` or none, because the instructions of those servers are also an input that the harness does not control.
- Start the operator of a run on the code of a project, such as a writer A/B whose arms write in a repository of a project, in the chosen repository of that project instead, and check the start folder by the skill `run-eval`, section 9, because the plugin reads the project conventions under `.claude/rules/conventions/` only from the start folder.
- Start each arm with its own Workflow tool call from the operator session, because a child workflow cannot call another workflow.
- New project agent types load only after a restart, so write every arm before you ask the person who runs the session for 1 restart, and ask each arm after it a yes or no question about its own text, to see which body it runs.
- Give each arm its body as an agent type, never inside the message of a Workflow tool call: the Workflow tool marks such a body as data, and the agent answers without reading it.
- Name each temporary agent file `ab-arm-<short word>-<arm>.md`, so that every such file is known as an arm by its name. `.gitignore` ignores these files by name, so a new arm file keeps this name; remove every one of them after the A/B.

An arm in which an agent reads the body from a file proves nothing, and an arm through `claude -p --system-prompt-file` proves nothing: both measured far from the installed judge on the same item.

Each arm names the sha256 of the body it ran, read at run time, because the installed plugin reloads a committed body during a session. The method of the hash is in `references/record-form.md`.

## 4. The controls

Run the target lines of the change at 12 calls per arm, each an expected or a forbidden line of `expected.md`. Run every expected and forbidden line of the judge type of the body as a control, at 6 calls per arm, and never a hand-picked few. This full control set is the gate of a body edit that ships alone. The record names the control lines whose claim reaches no report in any stored suite, traced and marked by `references/control-lines.md`, and a drop on such a line is reported and is no stop by itself.

In a batched release, the gate of each body edit is its targets only: the expected or forbidden line the entry is about and 1 forbidden line of a clean case, at 12 calls per arm, the old body against the variant as project copies at production effort, with the body hash of each arm. The full suite of the release is then the control, read case by case with `suite-compare.mjs` of the skill `run-eval`, never by its total. Run an attribution A/B, the old body against the new at 12 calls per arm, only on a case that newly fails on a judge type that changed. The record of such a gate has the `Kind` `A/B, targets only; the suite of the release is the control`. A line that cannot fail its case is no control: a finding fails its case only by an expected or forbidden line of its own in `expected.md`, or by the closing `Any other finding` line of its case. `node .claude/skills/run-eval/scripts/eval-integrity/check.mjs` lists which lines are live.

A new or changed rules entry ships with its eval cases: a positive case and, where the rule can draw a false finding, a clean twin, written fresh in a fictional domain or taken from the book.

## 5. The verify stage

A change to a rules section also reaches the refuter and the verifier, because their messages hold the rules of the check. In a copy of a stored run folder, delete the answers of the refuter and the verifier under `answers/`, run `plan` and `next --approved` with the new body, and ask the calls whose text changed. This needs no restart, because the scripts read the body of the repository.

A change that adds or widens a rule that clears a finding, such as an "unless" clause, needs a positive control through the refuter: a true finding of the same check, from a case whose expected finding the clause must not clear, run with the new check text at 12 calls per arm. A judge-only A/B does not show this, because the judge still raises the finding and the refuter then clears it.

Take each input of the refuter or the verifier from a stored review run of the case, and never build it from an A/B judge return, because the 2 differ in what the stage is shown. In the stored suites of `what-comments-over-unnamed-checks`, the S5 of the comment judge on the comment lines reaches the report, while a refute file built from an A/B return held a claim of the method judge, and the stage rejected it.

## 6. The reading

A change that fixes the target but breaks a control is not applied: a new finding on a clean control, a lost positive or a broken forbidden line stops it. It is set aside into the backlog of BMad with its A/B and what would bring it back, and the next wording starts again from section 2, never from the failed wording with 1 more condition. Where an arm fails, take the change apart: run the old body with only the new piece added, and the new body with only that piece removed.

Read a triage A/B of a failed case by a rule fixed before the first call: a wording effect where the 2 bodies are 4 or more of 12 apart; drift of the line where both are at or below 5 of 12; variance where they are within 3 and both are at 6 or above. Where the installed arm and the calibration copy differ by more than 3 of 12, the harness is suspect, and no arm counts.

An arm is worse on a measure only where its runs fall outside the spread of the runs of the other arm.

## 7. The record

Write 1 record per body change under `.claude/skills/test-agent-wording/records/`, named `<date>-<body file stem>-<short word>.md`, before the commit, and commit it with the change. The record is tracked and publishes, so it names a project only by its project alias and holds no home path and no client word; the analysis of the code of a project stays in its project folder. The commit gate refuses a staged agent body or a staged default whose hashes or settings no record holds; it reads this folder and the older local records under `.workspace/wording-tests/`, by `wordingTests.folders` of the maintainer settings. `references/record-form.md` holds the lines, the form of the arms, the role form for a default and the hash method.

After the last edit of the body and before the commit, run the checks of a commit by `AGENTS.md`, *The checklist*, with the fake run of the workflows, `node .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`, because it compares the settings and the shared blocks of the agent bodies.

## 8. Where each result goes

The A/B with its arms, its counts per expected or forbidden line, its reading, its cost and the path of its harness goes into the record, and a longer write-up into a dated report under `.workspace/reports/`. A ruling goes into the decisions record with its reason, by `.claude/rules/decider.md`, section 4. A change set aside goes into the backlog of BMad, with what would bring it back. The analysis of the code of a project goes only into its project folder, `.workspace/projects/<name>/`. A project keeps its narrow rules in its own `.claude/rules/conventions/`, so a rule that a run on the code of a project finds, and that holds only for that project, goes into that folder of its repositories, never into a body or a skill of the plugin.

## 9. Spending

An A/B or a replay runs without asking only where its estimate is under `spending.abTestOrReplayDollarsWithoutAsking` dollars of the maintainer settings, with your local settings over the shared default, by `.claude/rules/session-work.md`, section 3. State the estimate before the run and the measured cost after it, and ask the person who runs the session where a run is above the limits. A full suite waits for the go of that person where `spending.fullSuiteNeedsGo` is true.

## 10. A writer A/B

A change to the text of `code-style` that can change what a writer writes is measured by a writer A/B, by `references/writer-ab.md`. Its section 4 reads the arms shape by shape and states the variance of the review beside each count, in place of the 4 of 12 rule of section 6.
