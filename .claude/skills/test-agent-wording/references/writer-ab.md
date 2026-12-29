# The writer A/B of a change to the code-style skill

Contents: 1. The arms · 2. The review of each written change · 3. The convention check · 4. The reading · 5. The record

A change to the text of `plugins/laminar/skills/code-style/` that can change what a writer writes is measured by a writer A/B before it ships. The rules of the text stand in `.claude/rules/code-style-text.md`.

## 1. The arms

The arms are the current skill and a variant copy of the skill folder. Each writer gets the task of 1 case under `plugins/laminar/evals/code-style/` and reads the skill by the path of its arm. Run 3 writers in each arm on every case that the changed file touches, and 3 more in each arm only on a case whose split section 4, step 2, leaves undecided. A skill that runs as an installed plugin needs the deploy of the skill `move-the-version` before an arm can run it.

## 2. The review of each written change

Build each case with `node plugins/laminar/evals/grade.mjs --build <folder> <case>`, run the extract command of the review and then its plan command with `--judges` and the judge types that `node plugins/laminar/evals/grade.mjs --judges <case>` prints, and grade with `node plugins/laminar/evals/grade.mjs <case> <run folder>/review.md`. Count the kept findings of each arm by check and by place, with the items to consider apart from them, and read each one: a finding that the variant removes counts only where the written code changed for the reason the rule gives.

The review does not return the same findings each time it reads the same code, so measure its variance before you read a gap. In each case where the findings of the arms differ, review the same written changes again, with no new writer and with the same plugin copy and the same command, until each change of both arms has at least 3 reviews. The variance of the review in a case is the largest difference between the highest and the lowest count of 1 change in its reviews. Where a case has no second review, write that the variance is not measured.

## 3. The convention check

Run `laminar:check-conventions` on every written change of both arms, and compare its findings per arm. It shows whether the variant made the writer break a rule of the skill, and whether a new marked rule can be checked at all.

## 4. The reading

Read each case shape by shape, and never by the number of runs that pass, because that number mixes the choice of the writer with the variance of the review. Read in this order:

1. Name the shapes from the written code, before you open its reviews. A shape is the form a writer gave to the thing the case is about, such as a missing reply of a review held as a nullable field, or as a type of its own that stands for no reply. A person or a subagent on the model of `evalCases` in `subagents.models` of the maintainer settings names the shapes and gives the file that shows each one. No script names them: a script counts findings, and it cannot see that 2 writers wrote 1 shape under 2 names.
2. Write for each shape how many writers of each arm wrote it, such as 3 of 3 against 1 of 3. With 3 writers in each arm, the arms differ on a shape where all 3 writers of 1 arm and none of the other arm wrote it, and an equal split is no difference. Any other split is undecided, and 3 more writers in each arm may settle it: the arms then differ where they are 4 or more of 6 apart, counted over all 6 writers of each arm, and below that there is no difference on the shape. No third batch follows, and a split that gets no second batch stays undecided.
3. Write the findings on each shape in their own column, as the number of reviews that raised the finding out of all reviews of that shape, for each arm. A finding on code that no writer wrote belongs to no shape, so list it apart.
4. State the variance of the review beside each count of findings. The gap between the arms is the difference of their mean counts for 1 review, and the variance is counted in the same unit, kept findings or kept findings with the items to consider.

Call a gap in the findings a wording effect only where the gap is larger than the variance and the arms also differ on the shape that draws the findings. The same review reads both arms, so the text under test reaches a finding only through the code a writer wrote, and where 1 shape draws its finding more often in 1 arm than in the other, that difference comes from the review or from the rest of the change, not from the shape. Where the gap is within the variance, or the variance is not measured, ascribe the gap to no text. A difference of shapes by step 2 is a result of its own and needs no finding, because the review has no part in it.

The catch-all line of a case stays, and a run that fails by it is still reported, but that count alone decides no reading. The rule of 4 or more of 12 calls apart in `SKILL.md`, section 6, reads the calls of a judge and not the runs of a writer A/B.

A variant that lowers the findings by wording tuned to the case is rejected, by `.claude/rules/authority.md`. A variant that adds a finding of another check, or a convention finding, on a case it does not target, as a wording effect by the rule above, is not applied until a narrower wording fixes it. A miss of a writer is fixed by the general rule that the written code broke, worded for every case of that rule.

## 5. The record

Write the A/B, with its arms, its shapes per case and arm, the findings on each shape, the variance of the review, its cost and the path of its harness, into a dated report under `.workspace/reports/`. A ruling goes into the decisions record, and a change set aside goes into the backlog of BMad, with what reopens it. Code-style eval cases and writer A/Bs run without asking only where `spending.codeStyleEvalsWithoutAsking` of the maintainer settings is true, with your local settings over the shared default; state the cost after each run, and state the cost of a full review run on a case in its report.
