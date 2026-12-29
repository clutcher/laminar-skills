# The old text against the new one

Contents: 1. Where the evals stand · 2. A line and a case · 3. Before a paid run · 4. The run · 5. The reading · 6. A real design · 7. The held-out cases

## 1. Where the evals stand

The cases, the grader and the runner stand in `.workspace/briefs/guide-evals/` of the main worktree. Its `README.md` gives the form of a case and the prices. Below, `<evals>` is the full path of that folder. Git ignores it, so your clone may not hold it: then steps 1 to 6 of the skill still work, except the count of the stored designs, and you ask the maintainer for the folder before step 7. The runner needs Linux with `bwrap` and reads the login of 1 fixed profile folder, which `<evals>/runner/claudeCommand.mjs` names.

The word held-out is the word of this repository, and the folder is named `held-back/`. Never open that folder, and never print its lines.

Before you write into `<evals>`, ask whether another session uses it, because every run adds to the same ledger.

## 2. A line and a case

- A line asks for a principle of the book, and never for a likeness to a schema that exists. It names its ruling or its sentence of the book. Where a good design can go 2 ways, write the point under *No line* of the case.
- First add the line to a tuning case whose task already raises the question. Write a new case only where none does. A new case has another thing and another trade than every example of the guide and every other case.
- Write the 2 proof answers, 1 that passes the line and 1 that fails it, and run `node --test <evals>/scripts/tests/*.test.mjs`.
- Then count the fault at $0 on the stored answers of the guide of today: `node <evals>/scripts/grade-guide-case.mjs <case folder> <answer.md> ...`. It prints and changes no file. The answers of the arm `today` stand under `<evals>/results/<step>/`. Read those answers too, because a line can miss a fault that has another name. Where none shows the fault, the case cannot show a gain. Repair the line, or write a new case, and plan 2 runs of the old text on a new case first, because it has no stored answers. Where they show no fault either, buy no comparison for this change: it goes in on its ruling and its audit, the other cases still show whether it does harm, and the list of changes says that its gain is not measured.
- Read the brief of a case for its words first. A word of the brief ends up in the names of the design, so a name that comes from the brief says nothing about the guide.
- A question that no pattern can hold is a `Judge` line. The runner starts no judge, so you or a subagent that does not know the arm reads these lines.

## 3. Before a paid run

Write into the list of changes, before the first answer exists:

- **The arms**: the old text and the new text. Add the arm with no guide only for a new case.
- **The count**: the cases, the runs in each arm, the price of 1 run from `<evals>/results/ledger.json`, and the sum. Start with 2 runs in each arm. An old answer counts only where the text of its guide and its `task.md` are byte for byte the same.
- **What is better**: the new text has fewer bad lines, no line turns from good to bad, and no line is bad that is good with no guide. A line is bad in an arm where it fails in more than half of the runs.
- **What it could push too far**: name for each changed sentence the opposite fault, such as 1 more query for each row where the old fault was 1 field too many, and look for it in every answer.
- **The stop**: the dollars that end the run. The runner holds 2 hard stops in `<evals>/runner/ledger.mjs`, 1 for a step and 1 for everything in the ledger. Each run with a guide reserves its cap of `<evals>/runner/arms.mjs`, which is more than its price. So before the plan, subtract the sum of the ledger from the stop for everything, and count the caps against the rest. The person who pays sets both stops: give `--step-stop` the approved estimate, and where the plan does not fit, bring that person the numbers and change no stop yourself.

## 4. The run

Run every tuning case, also those that the change does not aim at, because they show the harm.

1. `node <evals>/runner/prove.mjs <step> <case> <guide folder>` proves the walls at $0, and writes its result under `<evals>/results/<step>/`. It must print `PROOF HOLDS`.
2. `node <evals>/runner/run.mjs <step>/<short case name> <case> today=<folder of the old text>:2 new=<folder of the new text>:2` runs 1 case. The runner copies each guide folder first, so an edit during the run reaches no arm. Steps with the same first part share 1 stop. Leave the arm `today` out where its stored answers count by section 3.
3. Where the runs of 1 arm differ on a line, run that case again with 2 more runs in each arm, under a new step name, and count all 4 runs. An equal split after that is undecided and counts as no gain.
4. Read the column `log faults` and the guide files that each run opened. A run that did not open the file of the changed sentence says nothing on that sentence.

A changed line costs no new run: grade the stored answers again as in section 2.

## 5. The reading

Read every answer beside the table, because a script line sees a word and not the design. A line can fail for 1 half of the design while the other half is repaired, such as an input that stays wrong for a change and is right for a read, and a line can pass because the design has another name for the fault.

For each case write: what the old text gave, what the new text gave, the part of the schema for each, and the reason that the writer names where it leans on a sentence of the guide. Then compare the number of types and requests, and look for each opposite fault of section 3. A sentence of the new text that a writer gives as the reason for a fault is the cause: go back to step 3 of the skill.

The result is better, not better, or undecided. Say it with the numbers and with the limit: 2 to 4 runs of a few cases can show a clear fault and prove no small gain. After 2 new texts with no gain, stop and bring the person the cause.

## 6. A real design

The eval cases use a plain agent and a short task. A real design shows whether the guide survives the long work of the architect of BMad (`bmad-method:bmad-agent-architect`).

- Write the task from the needs of the business, in the words of the people who do the work. Leave out every type name and field name of the design that exists, and put a fact of the project that a good design needs into the task. An unclear task gives faults that no guide can repair.
- The folder of the first feature beside `<evals>` holds its runner, with its brief, its walls and its $0 proof. 1 design cost about $1.50 with the guide. That runner reads the guide of the main worktree, which is the old text, and only its own brief. So copy its folder for each feature, and set `GUIDE_SOURCE` and the brief in the copy, or you test the text that you want to replace.
- Show the maintainer the design beside the one that exists, with the queries, the types and the changes in code, a short summary and each difference that matters. Say for each difference whether a principle, the project or only taste decides it. The design that exists can lose, and likeness is never the aim.
- Keep a task, a schema and an answer that come from a real project in its folder `.workspace/projects/<name>/`, by `.claude/rules/projects.md`, and take only the general question out of it.
- Each fault that the maintainer names becomes a line by section 2, so it cannot come back unseen.

## 7. The held-out cases

- `node <evals>/runner/run.mjs <step>/<n> <case> none:3 today=<old text>:3 new=<new text>:3` runs a case, and prints only counts for a held-out one. The person who runs the session gives you the names of these cases. The first set was estimated at about $10, so keep this money apart from the start. The writer of the text reads no line of them, no answer and no brief of them.
- Run each case 3 times with no guide, with the old text and with the new text. They pass where the new text has no more bad lines than each of the other 2.
- A pass says that no harm was seen, and proves no gain, because the lines are few.
- Where they fail, a person may read them to find the cause. They are tuning cases from then on, and an agent that did not see the new text writes new ones.
