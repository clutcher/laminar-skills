---
id: 7
type: story
title: "The project narrowing line without a type"
parent: epic-extraction-and-coverage
covers: [E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16]
okrs: []
invariants: [INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [5]
refined: true
hitl: false
risk: medium
---

# The project narrowing line without a type

## Description

A project narrows the scope of a laminar check by its id and scope, through its conventions files, and never turns it off; the line form drops the kind and names a check id and a name or an id prefix.

## Requirements

- **E02-REQ-13 — Narrowing read:** WHEN the paths of a project conventions file name the reviewed document, the reader shall read each narrowing line of that file, in the form `- Narrows: <check id> leaves out "<name>"` or `- Narrows: <check id> leaves out under <id prefix>`, with no type (AD-13).
- **E02-REQ-14 — Headings of a fixed template:** WHEN a narrowing line leaves out the headings of a fixed template for 1 check, the plan shall send those abstractions to no call of that check and list them as left out.
- **E02-REQ-15 — No rule in the skill:** The skill shall hold no rule for the headings of any template.
- **E02-REQ-16 — Never off:** IF a narrowing line names a check id that no judge declares, or names neither a name nor a prefix below the root of a tree, THEN the reader shall refuse it, because such a line turns the check off.

## Invariants & Boundaries

- Binding invariants: `INV-9`
- Must not change: the conventions files of any project.
- Fixed by a ruling: a project narrows and never turns off or adds to a laminar check (D465); the narrowing acts in the plan, so a narrowed pair costs no call and the report lists it.
- Fixed by the architecture, as PROPOSED: the line form `- Narrows: <check id> leaves out "<name>"` or `... leaves out under <id prefix>`, a name matched after the id normalization, a prefix of whole segments below the root; `ProjectNarrowings` and `ProjectNarrowingStop` are slimmed (AD-13).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-13 | A fixture conventions file with each form of the line | The reader reads each line | Read of the tests |
| E02-REQ-16 | A line with an unknown check id and a line with no name or prefix | Each is refused | Read of the tests |
| E02-REQ-14 | The headings of a decision template | The plan sends them to no PF1 call and lists them as left out | Read of the tests |

Verify: Read the reader and tests against AD-13; the builder runs no test (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/epic-extraction-and-coverage.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-13
- source — docs/records/decisions.md, D430, D465

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - project-narrowing-plan.test.mjs was still old (itemNames, kind) and needs a home for E02-REQ-14 (rewritten by 7.28)
  - reference.md still says 'items' elsewhere (6.5)
  - vocabulary rows: narrows line (drop the kind), left out by a narrowing (item words), the new identifiers
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.5 of epic step-engine replaces the place of the narrowing reader, and the check ids it knows, which now come from the check files. The text above stays as the record of what was written.
- 2026-12-30 — stays open: the read of the reader against AD-13 has no record, and no test is found for E02-REQ-14, the headings of a decision template that go to no PF call.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the read of the reader against AD-13. The test of E02-REQ-14 stands: .claude/skills/run-checklist/tests/abstraction-review/project-narrowing-plan.test.mjs, 6 of 6 pass with node --test on 2026-12-30.
