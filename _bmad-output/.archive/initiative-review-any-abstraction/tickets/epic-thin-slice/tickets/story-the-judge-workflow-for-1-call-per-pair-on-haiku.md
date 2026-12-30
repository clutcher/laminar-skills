---
id: 24
type: story
title: "The judge workflow for 1 call per pair on Haiku"
parent: epic-thin-slice
covers: [E01-REQ-10]
okrs: []
invariants: [INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [22, 23]
refined: true
hitl: false
risk: medium
---

# The judge workflow for 1 call per pair on Haiku

## Description

Step 7 of the order of work: the judge workflow, a thin layer that starts the calls of the plan in parallel, checks each return against the output form of its check with `additionalProperties: false` and resumes a stopped run.

## Requirements

- **E01-REQ-10 — Judge workflow:** IF a judge return holds a key outside its schema, THEN the judge workflow shall refuse the return; the workflow shall start 1 call per pair of the plan with the model and effort that the plan writes for it, and keep no map of default models.

## Invariants & Boundaries

- Binding invariants: `INV-6`, `INV-10`
- Must not change: the workflows of the code review.
- Fixed by a ruling: the Workflow tool as a thin layer (D474); the model and effort of each call from the plan (D498); no Read tool, because the message is inline (AD-8).
- Fixed by the architecture: `workflows/abstraction-review-judge.js` is slimmed with the output forms of the 4 checks; the fake run that tries the refusal of an unknown key is story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-10 | The workflow file | 1 call per pair with the model and effort of the plan, no defaults map | Read |
| E01-REQ-10 | The schemas of the 4 checks | `additionalProperties: false` and no key for a direction or a fix | Read |

Verify: Read the workflow against AD-12 and AD-18 and read that it holds no plan, result or cost logic; the builder runs no fake run (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-8, AD-12, AD-18
- source — docs/records/decisions.md, D474, D498

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (fake run of the workflow) and story 10.17, by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - WorkflowArgs createJudgeArgs must read messages/<callId>.txt into messageByCallId (6.4)
  - SaveCommands save-judge reads old returns[].findings (7.26)
  - check the UP1, IM1 and IM2 answer schemas against the new bodies (4.9 to 4.11)
  - effort is passed as an agent option, unverified
  - review-scripts.md section 6 names DEFAULT_MODELS and conflicts with AD-18 and D498: a rule change is needed
  - vocabulary rows messageByCallId, answer, ANSWER_SCHEMA_BY_CHECK_ID, sameDecisionAt, sameDataWriters, childId
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.4 of epic step-engine replaces the judge workflow. The text above stays as the record of what was written.
- Dropped: 2026-12-24 — story 13.4 of epic step-engine replaces the whole result of this story (D519), so nothing of it is left to review.
