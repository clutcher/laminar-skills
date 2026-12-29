# The check of a question before its first paid call

Contents: 1. Who checks, and what the scripts did · 2. The book · 3. The angles and their home · 4. What does not apply · 5. The brief · 6. The answer

A paid run shows whether a flow finds its lines, and never whether it is right. A flow that goes against the book, or a question that has 2 readings, can still win on the lines that shaped it.

## 1. Who checks, and what the scripts did

1 Opus subagent that wrote no form of the round checks all new and changed questions together, because 2 questions can pull against each other. Before it starts, run `node .claude/skills/run-checklist/scripts/check.mjs --file <agent file>` for each file, with `--root <copy>` and `--local-settings <your local settings file>` where the changed files stand in a copy of the repository, because the check of the quotes needs the book root. The agent leaves to it the quotes, the frame, the file name with its id, the size, the retired words, the words that name a fix, the client words and the hard wraps.

## 2. The book

The book is the measure of what the flow reports, and not of the form of a question. So a question needs no sentence of the book that asks the same: it may ask which entries are together, or directly whether all entries stand on 1 level of abstraction. 1 question alone may err where the join repairs it. Answer these points, each with the words of the book:

1. Which failure of the book does the answer show, or which correctness or performance reason, and which sentences on simple and on failing forms do you hold it against? Name the file and the section of each.
2. Does the flow contradict the book? Take 3 forms that the book calls simple and 3 that it calls a failure, from no case, at least half of them on the scale of the measure. 1 of the simple ones is a design that the book shows after its fix. For each form write by hand the answer of every question that the brief says will run, 1 answer for each reading of its text. Then import the script of the failure in a scratch module outside the repository, and call `decide` of the check with these answers. The flow contradicts the book where a simple form is reported or a failing one passes. Name also a question that errs alone, and the answer that repairs it.
3. Does each word of the book keep its book sense, by the glossary slice and the paragraph around the sentence? A word of its own is right where a reader at once knows it.
4. Does the question or the script hold a rule narrower than the book? Then name the ruling of the book's author that allows it, or say that it needs one. Another way to ask is no narrower rule.
5. Does the finding name the failure, and never the principle that the question asks about? Does an answer rest on what the reader meets, and never on a mere form, such as the ending of a name?
6. Is the question generic? Read it once on a section, a folder, a class and a table. For a question of 1 scale ask instead whether the key `scale` of its step names the scale, and whether a generic question could ask the same.
7. Is an example taken from a case? Search each example with the command below, which opens no held-out file, and report no word of a case of the confirming half.
8. Does 1 real message of each kind of input hold all that the question needs, does the question explain each part of it, and does nothing in it give the answer away, such as the same source line beside each member of a group?

```bash
/usr/bin/grep -rniF "<words of the example>" plugins/laminar/evals --include=document.md --include=expected.md --include=change.diff --include=base.diff
```

## 3. The angles and their home

Read each home, and judge the question by it:

| Angle | Home |
|---|---|
| The form of a question, and what a question never holds | `.claude/rules/agent-bodies.md`, section 17 |
| The same rule reads the same in 2 questions, no word belongs to 1 language, and no question names another agent | `.claude/rules/agent-bodies.md`, sections 4, 11 and 12 |
| No tuning to 1 case, no taste, no single design style, no fixed name word or folder | `.claude/rules/authority.md`, sections 5, 7, 10 and 12 |
| Every sentence has 1 reading: where you find a second one, write both down | `.claude/rules/prose.md`, sections 1 and 2 |
| How the text reads for the model and the effort of its step, and what can be cut | `.claude/skills/audit-agent-bodies/references/audit-methods.md`, sections 2 and 3 |
| A fact that a script could give, or a condition that the script should decide | `.claude/skills/audit-agent-bodies/references/audit-methods.md`, section 5 |
| 2 texts that pull in opposite directions | `.claude/skills/check-consistency/references/row-format.md`, section 3 |

For the last angle, compare the question with the other questions of its script, with the questions of other failures that see the same field, with the `guide` of its check and the skill `abstraction-guide`, with the skill `code-style`, and with the judge of the code review for the same failure. Write for each conflict 1 abstraction on which both speak. 2 questions may look at the same thing from 2 sides, so it is a conflict only where a writer who follows 1 text gets a finding of the flow by the other.

## 4. What does not apply

`.claude/rules/agent-bodies.md`, sections 1, 2, 5, 7, 8, 13 and 16, do not hold for a question, because it has no headings of a judge, no rules section that a merge cuts, no entries under Words and no refuter that reads it. The arms and the calls of `test-agent-wording` measure a form and do not read it, so they belong to the later steps of the round.

## 5. The brief

Start the agent with this text, and with nothing on the goal of the round or on the results of a form:

```text
Check these questions of the review of any abstraction, and the script that joins their answers, before the first paid call. You wrote none of them.
Questions: <paths of the agent files>, with the scripts of their failures: <paths>
Present form, where 1 exists: <paths>
Steps that run in the measure, and its scale: <all steps of the check, or the ids of those that run>
Real messages, 1 for each kind of input: <paths in a run folder that --prepare-only made>
Output of check.mjs: <text>. Do not repeat what it checks.
Read .claude/skills/improve-question/references/check-of-a-question.md, and answer its sections 2 and 3 for each question. Read the book under book.root of the local settings.
Open no held-out file. Change no file, make no model call and write nothing to git.
Report by section 6 of that file.
```

## 6. The answer

The agent gives 1 row for each question and each point of sections 2 and 3: passes, a defect, or needs a ruling. A row holds the words of the question, the sentence of the book or the rule, and for a defect the smallest change. The forms of point 2 stand below the table with their answers and the output of `decide`. Keep the table with the forms of the round, and show it in step 10 of the round.

Each defect says whether it stops the run:

- It stops the run where the flow contradicts the book, where a message gives the answer away, or where its repair changes a call, because the paid answers would then be useless.
- It does not stop the run where its repair changes only `decide` or the join, because the stored answers stay valid, or where it waits for a ruling whose lines count neither way.

A defect of a question goes back to step 4 of the round, and a defect of the script or of the message to step 1. A rule narrower than the book goes to the book's author.
