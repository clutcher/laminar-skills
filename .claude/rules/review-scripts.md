---
paths:
  - "plugins/laminar/skills/review/scripts/**"
  - "plugins/laminar/workflows/**"
  - "plugins/laminar/skills/design/scripts/**"
  - ".claude/skills/*/scripts/**"
  - ".claude/skills/*/tests/**"
---

# Rules for the review scripts, the design scripts and the workflows

Contents: 1. Scripts write data, bodies hold every instruction · 2. A quoted label matches the script · 3. The words of the scripts · 4. Node with no dependencies · 5. Tested on scratch repositories · 6. The defaults of model and effort · 7. 1 abstraction in a judge call · 8. Git · 9. The order of the lines a judge reads · 10. Word lists that hold across stacks · 11. A change that keeps the output · 12. 1 key for 1 fact of the design model · 13. A review of the plugin's own code · 14. Comments in the code of this repository · 15. The order of the modules

The scripts and the workflows under `plugins/` ship with the plugin, and the design scripts run in the skill `design`; the scripts and tests under `.claude/skills/` are maintainer files that do not ship. Sections 6, 7, 9 and 11 hold for the review scripts and the 2 workflows only, and section 15 for the review scripts only. Section 14 holds for every path above, the maintainer scripts and tests too. Load the skill `laminar:code-style` before you write or change them.

## 1. Scripts write data, bodies hold every instruction

Write into every file that a script writes for an agent only the data of that agent call, under short labels, such as `Repository root: <path>` or `Mode: patch`. Every instruction, and every explanation that is the same on every agent call, stands in the body of the agent that reads it. A body is cached and shared across agent calls while the input is paid on every agent call, and an instruction in 2 places contradicts itself once 1 of them changes.

The fake runtime, `node .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`, reports an instruction in a file a script writes for an agent.

## 2. A quoted label matches the script

Keep every label that a body quotes word for word equal to the label the script writes, and every constant a body states, such as the page size, equal to the constant the script uses. An agent that looks for a label the script no longer writes reads a missing value.

The fake runtime reports a label or a constant that differs.

## 3. The words of the scripts

Take every folder name, file name and identifier of the scripts and the workflows from `.claude/skills/run-checklist/data/vocabulary.md`, in its identifier form. A new term gets its row there before any code uses it. A word that a row retires for the scripts stands in no name, except a name in the Allowed senses of its row, such as a name that JavaScript or SARIF fixes.

The test `.claude/skills/run-checklist/tests/review-scripts/retired-words.test.mjs` reports a retired word in a name, and the rules check `vocabulary-consistency` keeps its lists equal to the vocabulary.

## 4. Node with no dependencies

Write every script in Node with no dependency outside Node itself, so it runs wherever Claude Code runs. A package that the plugin installs is a second thing a user must trust and keep current.

## 5. Tested on scratch repositories

Test a script by hand on a scratch repository outside this tree, never on this repository, and run the fake runtime after any edit to a workflow or to a message of an agent. This repository holds uncommitted work of other sessions, and a review run on it measures that work too. Run the script tests with `node --test .claude/skills/run-checklist/tests/review-scripts/*.test.mjs .claude/skills/run-checklist/tests/abstraction-review/*.test.mjs`; the globs are needed, because a folder argument fails.

## 6. The defaults of model and effort

Change a default of model or effort in 3 places together: the frontmatter of the agent file, the entry of its role in `plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json`, and the sentence of `plugins/laminar/skills/review/SKILL.md` that states them. Read a current default from those 3 places, never from a maintainer file. A change to a default needs a wording-test record keyed by its role, by the skill `test-agent-wording`. That file holds for the judges, the screens, the answer finder, the refuter and the verifier only, and no workflow holds a default. In the review by failure, a step of a check takes the model and the effort that its check file gives, or else `DEFAULT_MODEL` and `DEFAULT_EFFORT` of `scripts/checks/CheckFolder.mjs` of the skill `review`, and a text question takes the values of its entry in `scripts/document/abstractions/text/TextQuestions.mjs`. Change such a default together with the frontmatter of the frame `.claude/skills/run-checklist/data/question-agent.md` and of every question agent, because all of them name the same model and effort.

The test `agent-defaults` reports defaults that differ, and the check `wording-test-records` reports a changed default with no record.

## 7. 1 abstraction in a judge call

Give each judge call 1 target, and never join 2 targets into 1 call, because every finding of an answer takes the abstraction of its call. A call on 2 targets gives every finding to the first one.

## 8. Git

The git guard of the skill `hook-scripts` denies every git command that discards work or rewrites history, with its reason from `hooks.git` of the maintainer settings. Stage in 1 call, and commit in the next, because the commit gate runs before the whole call and sees the index from before the stage. The hooks do not see git inside a script file, an alias or a command built from a variable, so a script runs only the reading git subcommands, and the rule of `AGENTS.md`, *Commits and pull requests*, stays in force beside the hooks. A test that needs git builds its own fixture repository in a temporary folder.

## 9. The order of the lines a judge reads

Keep the order of the lines that a judge already reads in the code under review, and add new context after them. The order of the lines and a new context line move a judge as much as a change of wording, so a change that only reorders lines or adds context counts as neutral only after an A/B on a failing item, by the skill `test-agent-wording`.

## 10. Word lists that hold across stacks

Keep a word, a rule or a loop shape in a word list of the scripts, such as the I/O words, only where it means the same thing across languages and frameworks, and prefer a general rule, such as a call that ends or waits, over a list of names. A misfire or a miss on 1 measured repository is never the reason for a word, and a missed defect is acceptable, because the plugin is generic. Write 1 line on why each added word holds across stacks.

## 11. A change that keeps the output

Gate a change of the scripts that must keep what the review reports, such as a move or a rename, by equal messages and equal reports on the stored runs, at 0 agent tokens, and read every difference by hand; `.claude/skills/run-eval/scripts/prove-code-review.mjs` compares them, by `.claude/skills/run-eval/references/stored-run-comparisons.md`. Confirm a change that does change the output by an eval run.

## 12. 1 key for 1 fact of the design model

Keep each fact of the design model in 1 key, such as `change` on the inner abstraction of a folder for a created, moved or removed file, and let every script that needs the fact read that key. A second key for the same fact can disagree with the first, and a script that reads the other key misses what the designer wrote. Give every object of the model a closed form in `model/DesignModelForm.mjs`, so that the design check reports a key the form does not know. Add a key for a fact the form lacks to the form and to `design-model.md` together, also where no script reads it yet.

## 13. A review of the plugin's own code

Fix every finding of a review of the plugin's own code that holds before you move on, and keep no list of findings for later. Reject a finding only where it misreads the code or goes against a recorded ruling, and give the reason; a low confidence is no reason to skip a finding. A fix that changes what the review reports is still made, and an eval run confirms it in place of the same-output gate of section 11. Brief each fix agent with fix or reject only, and move the version only after every finding is worked through.

The installed plugin is the marketplace copy of the pushed `main`, not this working tree, so an edit you have not pushed does not reach it, and an update of the plugin can change it during your work. While the scripts change, review them with a frozen copy of the plugin at 1 fixed commit outside this tree, and name that commit in the report, so the reviewer is known and stays the same for the whole review. Before a review of a change that splits files, offer the person who runs the session a run with the module, class, decision and Design judges only, and state its cost first: git reads a split as new code, and a full review of it can plan thousands of judge calls.

## 14. Comments in the code of this repository

The scripts and tests of the plugin and of the maintainer setup hold no comment, except the 2 that the skill `code-style` allows: domain knowledge from outside this repository, such as a fact of a protocol or another tool, and the requirement or the deadline of a deliberate sacrifice. A header that says what a file does, a comment above a block, and a comment that explains why the code has its shape are replaced by a name.

## 15. The order of the modules

A module of the review scripts is a folder directly under `scripts`, or directly under `scripts/review`. It imports only modules that stand below it in the order of `.claude/skills/run-checklist/tests/review-scripts/ModuleOrder.mjs`, because 2 modules that need each other can only be read and changed together. Where code needs a module above it, move the part to the lower module that owns it, or let the caller above hand it down. A new module gets its place in that order in the same change, and the test `module-order.test.mjs` beside it fails on an import against the order and on a module without a place.
