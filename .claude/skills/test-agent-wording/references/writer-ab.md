# The writer A/B of a change to the code-style skill

Contents: 1. The arms · 2. The review of each written change · 3. The convention check · 4. The reading · 5. The record

A change to the text of `plugins/laminar/skills/code-style/` that can change what a writer writes is measured by a writer A/B before it ships. The rules of the text stand in `.claude/rules/code-style-text.md`.

## 1. The arms

The arms are the current skill and a variant copy of the skill folder. Each writer gets the task of 1 case under `plugins/laminar/evals/code-style/` and reads the skill by the path of its arm. Run the same number of writers in each arm, at least 3, on every case that the changed file touches. A skill that runs as an installed plugin needs the deploy of the skill `move-the-version` before an arm can run it.

## 2. The review of each written change

Build each case with `node plugins/laminar/evals/grade.mjs --build <folder> <case>`, run the prepare command with `--judges` and the judge types that `node plugins/laminar/evals/grade.mjs --judges <case>` prints, and grade with `node plugins/laminar/evals/grade.mjs <case> <run folder>/review.md`. Count the kept findings of each arm by check and by place, and read each one: a finding that the variant removes counts only where the written code changed for the reason the rule gives.

## 3. The convention check

Run `laminar:check-conventions` on every written change of both arms, and compare its findings per arm. It shows whether the variant made the writer break a rule of the skill, and whether a new marked rule can be checked at all.

## 4. The reading

A variant that lowers the findings by wording tuned to the case is rejected, by `.claude/rules/authority.md`. A variant that adds a finding of another check, or a convention finding, on a case it does not target is not applied until a narrower wording fixes it. A miss of a writer is fixed by the general rule that the written code broke, worded for every case of that rule.

## 5. The record

Write the A/B, with its arms, its counts per case, its cost and the path of its harness, into a dated report under `.workspace/reports/`. A ruling goes into the decisions record, and a change set aside goes into the backlog of BMad, with what reopens it. Code-style eval cases and writer A/Bs run without asking only where `spending.codeStyleEvalsWithoutAsking` of the maintainer settings is true, with your local settings over the shared default; state the cost after each run, and state the cost of a full review run on a case in its report.
