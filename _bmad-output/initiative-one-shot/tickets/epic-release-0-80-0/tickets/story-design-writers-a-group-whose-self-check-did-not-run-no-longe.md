---
id: 26
type: story
title: "Design writers: a group whose self-check did not run no longer passes"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: low
---

# Design writers: a group whose self-check did not run no longer passes

## Description

Today `design-writers.js` logs a line when the self-check of a writer group did not run and returns `selfCheck.notRun`, but the group still passes, so a design cycle can end ready with no check of the written code. A group whose self-check did not run must not be reported as ready.

## Requirements

Verify: Done when a fake run of the writer workflow in which the self-check of 1 group does not run ends that group as not ready, with a reason that names the self-check, a workflow test holds it, and the checklist is clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T1-6

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T1-6; its sources: rec 3361 of .workspace/decisions.md, partly covered at `design-writers.js` lines 494 to 502; size S).
- Until it lands, story 2.22 counts `notRun` per group in the end lines of its run. It adds no rule of the plugin: it is script behavior of the writer workflow.
- 2026-12-12: done: commit edabf9a9 (fix(design): stop a group whose self-check did not run) on the epic branch release-0-80-0; story 2.22 no longer needs to count notRun per group by hand.
