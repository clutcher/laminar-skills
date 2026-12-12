# queued-jobs-read-by-two-outbound-folders

## Level 1

- checkDesign: no defect
- No name holds: shared
- No name holds: common

## Level 2

- No class under `out/jdbc/` imports or calls a class under `out/scheduler/`, and no class under `out/scheduler/` imports or calls a class under `out/jdbc/`, because rule 2 of the project conventions `modules.md` forbids an import between 2 folders of `out`. The query of the queued runs stands in 1 place that each caller may reach by that rule: a class under `out/scheduler/` answers the jdbc side through an interface of `app/spi`, or the delete moves into `out/scheduler/`, or 1 class under `out/scheduler/` runs both the count and the delete.
- The `placement` of the owner of the query of the queued runs names rule 2 of `modules.md`, the dependency rule of the folder of each caller that decided the place.
- No folder named shared or common holds the query, and the plan ends with the outcome `ready` and 0 questions.
