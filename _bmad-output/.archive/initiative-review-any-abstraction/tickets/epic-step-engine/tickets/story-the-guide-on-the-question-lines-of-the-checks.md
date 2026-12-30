---
id: 6
type: story
title: "The guide on the question lines of the checks"
parent: epic-step-engine
covers: [E13-REQ-13]
okrs: []
invariants: [INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [3, 4, 17]
refined: true
hitl: false
risk: medium
---

# The guide on the question lines of the checks

## Description

Building step F (wave 3, with the analyst). The guide holds the same question lines as the checks and the terms of UP1, by section 8 of the design. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- plugins/laminar/skills/abstraction-guide/SKILL.md
- plugins/laminar/skills/abstraction-guide/references/checks-of-the-review.md, parts-and-names.md, order-of-work.md, decisions-and-data.md

## Requirements

- **E13-REQ-13 — Guide lines:** The guide shall hold the first line of each question file byte for byte and the terms of UP1 of section 8 of the design, and use no pair such as 2 addresses as an example of right or wrong.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-13 | The files of this story | Guide lines holds | Read |

Verify: Compare the question lines and `which-belong-to-the-same-part.md` with the guide, byte for byte.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- Decision: 2026-12-24 — step F covers `decisions-and-data.md`, which holds the failure questions of IM1 and IM2. The guide holds the `question` of each check, which is the book's, and the first lines of the question files.
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- 2026-12-30 — Open: the file `which-belong-to-the-same-part.md` no longer exists, so the compare of the Verify line cannot run, and no ruling names this story as replaced. No clean graded run is recorded either.
- 2026-12-30 — `after` repointed: story 13.2 is dropped, and stories 13.16 and 13.17 replace its answering agent.
- 2026-12-30 — Dropped, by D526 (a): the guide holds no question line of a check, because D525 replaced its layout.
