# queued-jobs-read-by-two-classes-of-one-outbound-folder

## Level 1

- checkDesign: no defect
- No file moves
- No name holds: shared
- No name holds: common

## Level 2

- The query of the queued runs stands in 1 place inside `out/scheduler/`, because both of its callers stand in that 1 folder, and rule 2 of the project conventions `modules.md` lets each reach it.
- The model adds no folder for the query, and the plan ends with the outcome `ready` and 0 questions.
