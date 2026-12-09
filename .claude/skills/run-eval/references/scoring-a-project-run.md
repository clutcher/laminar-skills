# Scoring a run on the code of a project

Contents: 1. The wall between the operator and the scorer · 2. The order of 1 pull request · 3. What every run records · 4. The 2 recall tracks · 5. The triage · 6. The run on the state that landed · 7. Where the tallies go · 8. From a miss to a change · 9. What a scorer must not do

The skill `run-eval`, section 9, gives the rules for the end state of a real change and for the comments of a human reviewer. This file gives the steps from a run folder to its scores. Every file it names for a project stands in the project folder, `.workspace/projects/<name>/`, by `.claude/rules/projects.md`.

## 1. The wall between the operator and the scorer

The operator runs the review and reads only the targets of the run: the repository, the commits of each state and the scope of each change. The scorer reads the evaluation material: the comments of the human reviewer, the reshaping set and the scored baselines. Keep the targets and the evaluation material in 2 folders, so the operator can read 1 folder whole.

The scorer never runs a review of the same state after it read the material, and the operator never reads the material. A run whose operator saw the material is no measurement. The wall stands in the folders, not in care.

## 2. The order of 1 pull request

1. Review the state that the human reviewer saw, which is not always the tip of the branch, because the writer may have pushed fixes after the comments. Scope the change to the files that the pull request touched.
2. Compare the run with the refactor: take what the writer changed between that state and the state that landed, and ask for each change whether the review found it.
3. Review the state that landed. The expected result is close to silence.
4. Read the skill against both runs and the comparison: what it missed and why, what it reported that was not worth a report, and where it departs from the book. Then change the skill.

Score 1 pull request at a time, and change the skill between 2 pull requests. Add a second model or repeated runs only after the cost is within the bar of `bar-of-a-run.md` and 1 pull request is scored whole, because a comparison on an instrument that still changes measures 2 things at once.

Every run reviews the whole change, also the part that the refactor did not cover. A finding on such a part is neither a hit nor a miss on either track, and only a person who knows the code of the project reads it.

## 3. What every run records

Record the findings with their evidence, the first line of the report as it stands, the sections `Not run` and `Limits` whole, the version and the arguments of the run, the state it reviewed, the agent count, the model of each agent, the tokens per agent and in total, the wall time split into the agent phases, and the bar the run is judged against. A run with unfinished items, or with items that the scope dropped, is scored with that fact beside the tally.

## 4. The 2 recall tracks

Report the 2 tracks apart, and never average them, because an average hides both.

- Comment recall measures what the human reviewer wrote. For each comment, find the findings on the same file within 10 lines of it. The comment is a hit where a finding reports the same issue, whatever fix it asks for; the direction of the finding is not scored on this track.
- Reshaping recall measures what the reviewer changed. For each item of the reshaping set, a boundary and the direction the refactor took it, find whether the review names the same boundary with the same class of problem. Score the class of problem, never the shape the review proposes.

Write hit or miss for each item. For a miss, say which kind it is: no check covers the issue, or a check covers it and did not fire. Name the check that should have caught it, and read in the sweep of the run and in `Not run` whether it ran on that item. A check that ran, held the evidence and did not fire is a worse defect than a check that is absent.

## 5. The triage

| | The refactor fixed it | The refactor did not fix it |
|---|---|---|
| The review flagged it | A hit, whether a comment names it or not | For a person who knows the code of the project to rule on; no agent classifies it |
| The review missed it | A miss, with its kind | Nothing to record |

Classify each change of the refactor as a design defect fixed, a requirement built late, or not clear. Only a design defect fixed is a target of reshaping recall, because whether code meets its requirement is a declared limit of every check. The other 2 are recorded and leave the count.

## 6. The run on the state that landed

Count the findings of the run on the state that landed, and record the count beside the count of the first run. The count is the measurement, before any item is ruled on: findings in the tens on code that passed its own review are below the bar of that review. A person who knows the code of the project rules on each finding: kept for a reason outside the code, rejected, or a defect the refactor missed. No agent and no scorer classifies these findings as false.

## 7. Where the tallies go

The tallies per item name comments and code of the project, so they stay in the project folder, 1 file per run. A tracked text keeps only defect classes and which rules held, by `.claude/rules/projects.md`.

A published eval case drawn from a scored item is written fresh in a fictional domain, from the shape of the item: its scale, the boundary, what is wrong, the direction and the check that owns it, with no file, name or domain word of the project. The check `client-words` reads the eval suite before it lands.

## 8. From a miss to a change

A miss where a check covers the issue goes first through the diagnosis of the skill `test-agent-wording`, section 2: rerun the stage that missed 1 effort setting higher, and read the text only where that does not fix the miss. A miss where no check covers the issue goes to the book before any check is written, by `.claude/rules/authority.md`. A false finding that the verifier kept goes through the same diagnosis.

## 9. What a scorer must not do

- Average the 2 tracks.
- Classify a finding that the refactor did not act on.
- Score a direction on the comment track, or a shape on the reshaping track.
- Read the evaluation material and then operate a later run of the same state.
