---
id: 5
type: story
title: "The list of what the code-run way in skips"
parent: epic-rulings-of-the-write-phase
covers: [E12-REQ-07]
okrs: []
invariants: [INV-2]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The list of what the code-run way in skips

## Description

The code-run way in builds no abstraction from test code or from a file it cannot read, and says nothing about it. It keeps skipping them and lists them. Kind of work: script code (builder A).

## Requirements

- **E12-REQ-07 — Test code:** WHEN the code-run way in skips an abstraction of test code, `coverage.md` and `coverage.json` shall list its path, its name and the reason.
- **E12-REQ-07 — Unreadable file:** WHEN it skips an abstraction because it cannot read the file, `coverage.md` and `coverage.json` shall list its path, its name and the reason.
- **E12-REQ-07 — Nothing skipped:** IF nothing was skipped, THEN the coverage output shall say so.
- **E12-REQ-07 — Still no stop:** The code-run way in shall go on after a skip.

## Invariants & Boundaries

- Binding invariants: `INV-2`
- Not covered: a list of abstractions left out for another reason, such as a scale that is neither class nor method, and the coverage output of a document.
- Must not change: the counts that the report prints under `Coverage`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Test code | Given a run folder with a test class | Then both coverage files list it, and no abstraction is built from it | Unit test |
| Unreadable file | Given an abstraction whose file cannot be read | Then both coverage files list it | Unit test |
| Nothing skipped | Given only readable production code | Then the list is empty and says so | Unit test |

Verify: Read the scripts and their tests; the tests are written and not run (D495), and story 10.1 runs them.

## Notes

- Files: under `plugins/laminar/skills/abstraction-review/scripts/extract/`, `code-run/CodeRunAbstractions.mjs`, `code-run/CodeRunStep.mjs` and `document/CoverageReport.mjs`; tests `code-run-abstractions.test.mjs` and `coverage-report.test.mjs`.
- Bump `COVERAGE_VERSION` where a reader of `coverage.json` checks the set of keys.
- The sentence of `reference.md` on the code-run way in is story 12.7.
- 2026-12-30 — stays open: no test is found for the rows Unreadable file and Nothing skipped; the row Test code has its test.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.12, by D526 (a).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-rulings-of-the-write-phase/epic-rulings-of-the-write-phase.md, section Requirements
- source — docs/records/decisions.md, D516, D495
- 2026-12-23 — written in phase 1 for the rulings of D516 (D495), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix (`code-run-abstractions.test.mjs` and `coverage-report.test.mjs`), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
