---
id: 7
type: story
title: "The rules checks on check files and question files"
parent: epic-step-engine
covers: [E13-REQ-14]
okrs: []
invariants: [INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [2, 3, 4]
refined: true
hitl: false
risk: medium
---

# The rules checks on check files and question files

## Description

Building step G (wave 3). The rules checks of the checklist read the new files. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- .claude/skills/run-checklist/scripts/checks/ and scripts/records/: guideRecords, quotes, bodyForm, ruledSentences, wordingTestRecords
- .claude/skills/run-checklist/tests/rules/

## Requirements

- **E13-REQ-14 — Rules checks:** The rules checks of the guide records, the quotes, the body form, the ruled sentences and the wording-test records shall read the check files and the question files, and hold 1 wording-test record for each question, which names its generated agent file (E13-REQ-33).

## Invariants & Boundaries

- Binding invariants: `INV-7`
- Must not change: the code review and its judges (INV-10).
- Fixed by a ruling: D519 and D520; phase 1 writes only and runs nothing, so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-14 | The files of this story | Rules checks holds | Read |

Verify: Read each rules check and its tests.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design — .workspace/reports/2026-12-24-winston-step-engine.md, section 9
- source — docs/records/decisions.md, D518, D519, D520

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495, D519).
- 2026-12-24 — written in phase 1 (D495, D519, D520), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — the commit gate reads the generated agent file of a question in place of the question file, and the check `question-agents` joins these checks (story 13.16).
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D524 (a) and (d): the rules checks of E13-REQ-14 read 1 script for each failure, and `question-agents` also holds 1 id for each question and the folders of the group and the failure (story 10.34 of epic test-evaluate-fix). The text above stays as it was written.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
