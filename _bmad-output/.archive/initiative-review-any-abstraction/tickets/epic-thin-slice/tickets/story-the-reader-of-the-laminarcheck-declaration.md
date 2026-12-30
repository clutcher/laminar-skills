---
id: 20
type: story
title: "The reader of the laminarCheck declaration"
parent: epic-thin-slice
covers: [E01-REQ-06, E01-REQ-28]
okrs: []
invariants: [INV-8, INV-9]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [19]
refined: true
hitl: false
risk: medium
---

# The reader of the laminarCheck declaration

## Description

Step 4 of the order of work: the reader of the frontmatter key `laminarCheck` of a judge file, which replaces the reader of data lines in the body, and the rules checks of the checklist that read it, each with a fixture judge file per field and per refusal.

## Requirements

- **E01-REQ-06 — Check declaration:** The declaration of each check shall stand in the frontmatter key `laminarCheck` of its judge file, and a script shall read its id, failure, question, guide sentence, types, sends and requires from there, and refuse an unknown key, an unknown type, an unknown piece and a `requires` expression that does not parse (D501, D511).
- **E01-REQ-28 — Rules checks read the key:** The rules checks of the checklist that read judge files, the quote check of `question`, the body form and the vocabulary, shall read the key `laminarCheck`, and each field and each refusal of the reader shall have a fixture judge file.

## Invariants & Boundaries

- Binding invariants: `INV-8`, `INV-9`
- Must not change: the judge files of the code review and its checks.
- Fixed by a ruling: the key holds `id`, `failure`, `question`, `guide`, `guideSource`, `types`, `sends` and `requires` (D501, D511); the question stands only in the key (D508); the check id keeps the form of D492.
- Fixed by the architecture: `checks/CheckDeclarations.mjs` and `checks/CheckDeclarationStop.mjs` are new, `CheckRecords` and `CheckRecordStop` are dropped; the rules checks of the guide records, the body form and the quote check of `question` read the key.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-06 | A fixture judge file per field | The reader returns each field | Read of the tests |
| E01-REQ-06 | A fixture with an unknown key, an unknown type, an unknown piece and a `requires` that does not parse | Each is refused with its name | Read of the tests |
| E01-REQ-28 | The rules checks of the checklist | They read `laminarCheck` and no data line of a body | Read |

Verify: Read the reader, the rules checks and the fixtures against AD-7; the builder runs no test or checklist (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-7
- source — docs/records/decisions.md, D492, D501, D511, D508

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (tests, rules checks); the live judge files still read old until the judge stories run, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - a sends incoming.<v> against a requires value mismatch is not refused
  - still importing CheckRecords: plan/JudgePlan.mjs, plan/JudgeMatch.mjs, cli/LaterCommands.mjs, extract/code-run/CodeRunReach.mjs, tests planFixture.mjs, run-eval/tests/document-integrity.test.mjs
  - vocabulary rows; retire the CheckRecords / check records reader row
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.3 of epic step-engine replaces the reader of `laminarCheck`, which leaves. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.3 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
