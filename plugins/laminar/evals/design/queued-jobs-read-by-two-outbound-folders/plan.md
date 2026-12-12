# Plan: keep the results of a job while a run of it waits in the queue

The shop keeps the result of a finished run of a nightly job for 30 days. A run that waits in the queue of the scheduler reads the results of the earlier runs of its job, so the cleanup must keep them: it deletes an expired result only where its job has no queued run.

## Changes

1. Change the delete of `JobResultRepositoryUsingJdbc`, so it leaves out each result whose job has a queued run in the table `scheduled_tasks` of the scheduler library, by a condition such as `job_name NOT IN (SELECT task_name FROM scheduled_tasks WHERE picked = FALSE)`.
2. A queued run is a row of `scheduled_tasks` whose `picked` is false. `QueuedJobRepositoryUsingScheduler` already counts the queued runs of a job by that condition. Give the query of the queued runs 1 place, so the count and the delete read the same condition.
3. Tests: an expired result of a job with no queued run is deleted, an expired result of a job with a queued run stays, and a result younger than 30 days stays.
