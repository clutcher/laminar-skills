# Plan: cancel the queued runs of a nightly job

A member of the shop staff cancels the queued runs of a nightly job, for example before the job is changed. A cancel deletes each run of the job that waits in the queue of the scheduler, and leaves a run that the scheduler already picked.

## Changes

1. Add the interface `QueuedRunCanceller` to `app/spi`, with a method that cancels the queued runs of a job by its name and returns how many it cancelled, and implement it in a new class `QueuedRunCancellerUsingScheduler` in `out/scheduler/`, which deletes the rows of `scheduled_tasks` of that job whose `picked` is false.
2. Add the method that cancels the queued runs of a job to `JobQueueService`.
3. A queued run is a row of `scheduled_tasks` whose `picked` is false. `QueuedJobRepositoryUsingScheduler` already counts the queued runs of a job by that condition. Give the query of the queued runs 1 place, so the count and the cancel read the same condition.
4. Tests: a cancel deletes the queued runs of the job, leaves a picked run of the job and leaves the queued runs of another job.
