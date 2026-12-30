---
id: 53
type: story
title: "FF, LI, LD and IM on the 3 eval documents that hold their lines"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-48, E09-REQ-50, E09-REQ-55]
okrs: []
invariants: [INV-12]
context: []
after: [15, 49, 51, 24]
refined: true
hitl: true
risk: high
---

# FF, LI, LD and IM on the 3 eval documents that hold their lines

## Description

It is known what the 4 checks find and wrongly report on documents, before the files of all documents are frozen. The runs are on the 3 eval documents that hold lines of these checks; story 10.51 writes the lines that are missing.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, also where the local limits allow it without one (D517 g), THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).
- **E09-REQ-55 — Wrong findings first:** WHEN the session reports a result of a test of a question or of a setup, it shall report the wrong findings on clean lists apart from the missed failures, and before them, because this engine has no refuter that would drop a wrong finding.
- **E09-REQ-50 — Single step first:** Before any whole paid run of the checks on an incomplete mental model on the documents, the step `whoChangesItWithoutTheOwner` of `IM/changeInSeveralPlaces` shall be asked alone by `plan --only` with `--answers`, on writers of each of its 3 answers, and the result shall be read.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-55 | 3 runs on the 3 documents | Wrong findings on clean lists stand apart and first, then found and missed lines | Grade, read |
| E09-REQ-50 | The step alone, before the runs | Its answers are read first | Story 10.24 |

Verify: Done when 3 runs stand with estimate, go and measured cost, and the wrong findings are read.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- Open: the 3 documents are named when the lines of story 10.51 stand.
- A miss goes to story 10.52.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.10, by D526 (a).
