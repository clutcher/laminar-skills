---
id: 24
type: story
title: "The script tests and the checklist run once, then the maintainer reviews"
parent: epic-settled-engine
covers: [E15-REQ-23, E09-REQ-02, E09-REQ-03, E09-REQ-04, E09-REQ-05, E09-REQ-06, E09-REQ-07, E09-REQ-34, E09-REQ-35, E09-REQ-46]
okrs: []
invariants: [INV-1, INV-2, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [23, 30, 31, 32]
refined: true
hitl: true
risk: medium
---

# The script tests and the checklist run once, then the maintainer reviews

## Description

The script tests, the checklist, the fake runs of the stage workflow and the integrity pass of the eval cases run 1 time on the final tree of phase 1, at no model cost, and each failure is fixed at its source. The renamed scripts of epic book-wording pass the same-output gate.

**Files.**

- No file of its own; each failure is fixed in the file that causes it

**Depends on:** 15.23, 15.30, 15.31 and 15.32. **May run beside:** None.

## Requirements

- **E15-REQ-23 — Checklist clean:** WHEN the checklist runs on the final tree of phase 1, it shall report no failure, and the builder shall read its whole output.
- **E09-REQ-02 — Unlisted word:** IF a shipped file of the generic review uses a word with no vocabulary row, THEN the rules check of the vocabulary shall report it.
- **E09-REQ-03 — Fake runs:** WHEN the fake run of the stage workflow runs the text stages of the extraction, the stages of every check and the other setups, each shall pass.
- **E09-REQ-04 — Wrong form:** IF an answer holds a key outside its form or breaks `of` or `eachOnce`, THEN `next` shall refuse it, offer the call 1 more time and never ask again because of what it says.
- **E09-REQ-05 — Integrity pass:** WHEN the integrity pass of the skill run-eval runs on the eval cases of the review, it shall fail an expected line that no check can raise.
- **E09-REQ-06 — Free checks of the skills:** WHEN the checks of the checklist read the files of the skills, they shall report no host construct, frontmatter, skill-name, client-word or guide-record failure.
- **E09-REQ-07 — Fix the cause:** IF a check or a test fails, THEN the builder shall fix the cause in its source file and run it again.
- **E09-REQ-34 — Unit tests:** WHEN the unit tests run on the branch, each shall pass, and each failure shall be fixed at its source.
- **E09-REQ-35 — Tests at no model cost:** WHEN the tests of the fields, the calls, the cost plan and the loader run, they shall list the abstractions that each check reaches on each eval document and abstractions file and show that the copied price rows equal the table of the code review, and a reviewer shall read the reach lists before any paid run.
- **E09-REQ-46 — Same output of the renamed scripts:** WHEN the extract and prepare commands run on every eval fixture of the review with the scripts of commit 4a2bff37, the release 0.80.2 on `main` before this branch, and with the scripts of the branch, by `.claude/skills/run-eval/scripts/eval-frozen-compare.mjs`, the output shall be byte-identical apart from the renames of epic book-wording, and the builder shall read every difference by hand (`.claude/rules/review-scripts.md`, section 11).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-10`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-02 | A copy of a shipped file with a word that has no row, outside the tree | The vocabulary check reports the word | Rules check |
| E09-REQ-03, E09-REQ-04 | The text stages, every check and the other setups; a fake answer with an extra key | Each fake run passes; `next` refuses the answer and offers the call 1 more time | Fake run |
| E09-REQ-05, E09-REQ-06 | An expected line that no check can raise; the files of the skills | The integrity pass fails it; no host, frontmatter, name, client-word or guide failure | Integrity pass and checklist |
| E09-REQ-34, E09-REQ-35 | The unit tests, the eval documents and the price rows | All pass; the reach list of each check is read | Test run, output read |
| E09-REQ-46 | Every eval fixture, scripts of 4a2bff37 and of the branch | Byte-identical apart from the renames of epic book-wording | eval-frozen-compare, each difference read |
| E15-REQ-23, E09-REQ-07 | The final tree | The checklist reports no failure | Checklist, whole output read |

Verify: Done when the tests, the checklist, the fake runs and the integrity pass report nothing, the reach lists are read, each difference of the same-output gate is a rename,.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- source — docs/records/decisions.md, D524

## Notes

- Paid runs: none.
- Run the checklist in the background and read its whole output (AGENTS.md, section The checklist).
- This story was 10.1. It is the first run of epics book-wording, rulings-of-the-write-phase, step-engine and extraction-by-scripts, whose new and changed tests it also runs.
- Done needs the review of the maintainer; it takes the place of the open question on the review of the first write phase.
- 2026-12-26: 2 reviewers read the whole change of phase 1 and found about 20 defects. Their fixes are in work, so no story of this epic is done before this checklist is clean.
- 2026-12-26: the review of the maintainer moved to the pull request (story 10.12), where the older text above names it.
- 2026-12-30 — Open: the tests and the rules checks pass and the full checklist ran clean on the released content, but no line records that the reach lists were read or that each difference of the same-output compare is a rename.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the reach lists and the check that each difference of the same-output compare is a rename.
