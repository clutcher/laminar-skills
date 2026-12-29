# The test of a question agent

Contents: 1. The diagnosis · 2. The arms · 3. The gate · 4. The record

A question agent of the review of any abstraction stands under `plugins/laminar/agents/abstraction-review/`, and a script decides from its answers. So its test differs from the test of a judge in the 4 points below. For the rest, `SKILL.md` holds. The skill `improve-question` gives the order of a whole round.

## 1. The diagnosis

Read the stored answers of the check first, and find the first step that goes wrong. The Workflow tool call of this review has no effort argument: the model and the effort of a question stand in its step in the script of its failure, or in the defaults that `.claude/rules/review-scripts.md`, section 6, names. So a rerun with a higher effort is an arm of its own, with the changed step. Try it after a smaller question and after new words. Before the first paid call of a new form, another agent checks it by `.claude/skills/improve-question/references/check-of-a-question.md`.

## 2. The arms

- Each arm is a frozen copy of the plugin at the same commit, with the changed agent files and scripts of failures as a patch: `freeze-version.mjs` with `--commit` and `--patch`. `run-headless.mjs` loads it by `--plugin-dir` in fresh headless sessions, so an arm needs no file `ab-arm-*` and no restart. `.claude/skills/run-eval/references/abstraction-review-runs.md`, sections 1 to 3, gives both commands.
- Every arm asks on the same stored abstractions, at the model and the effort of its step.
- This is not the harness F4a, and no test compared the 2. The record says so.

## 3. The gate

Run each arm 3 times over every document of the half under test, in place of the 12 and the 6 calls per arm of `SKILL.md`, section 4, because 1 run already asks the question on many abstractions. The controls are all expected and forbidden lines of the check, never a chosen few, and the unread documents of the round. The goal that was written before the first run decides, read by the spread rule at the end of `SKILL.md`, section 6. The rule of 4 of 12 does not hold here.

## 4. The record

Write 1 record for each agent file that changed. Where several texts changed together, each record says that its counts are those of the whole check. The line `Harness` names the plugin copies and `--plugin-dir`, and a line `Limits` names the number of runs, what the author had read, and who judged the unlisted results.
