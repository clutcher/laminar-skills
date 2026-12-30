---
id: 15
type: story
title: "The smallest answer of each question"
parent: epic-step-engine
covers: [E13-REQ-29]
okrs: []
invariants: [INV-5, INV-6, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [14]
refined: true
hitl: false
risk: medium
---

# The smallest answer of each question

## Description

4 text fields that no finding and no later step reads leave the answers, 2 texts get shorter, and the 4 question files that named the fields say it in the words of section 3 of the design. `R/` stands for `plugins/laminar/skills/abstraction-review/`, `T/` for `.claude/skills/run-checklist/tests/`, and `C/` for `.claude/skills/run-checklist/`.

## Files

- R/analyse-abstractions/prediction-failure/PF1.mjs, R/analyse-abstractions/unnamed-part-failure/UP1.mjs, R/analyse-abstractions/incomplete-mental-model/IM2.mjs: only the key `answer` of the steps `whatTheNameDoesNotPredict`, `whatEachIsFor`, `whichKindTheNameSays`, `whoWritesTheSameData` and `whoChangesItWithoutTheOwner`
- R/analyse-abstractions/prediction-failure/what-the-name-does-not-predict.md, R/analyse-abstractions/unnamed-part-failure/which-kind-the-name-says.md, R/analyse-abstractions/incomplete-mental-model/who-writes-the-same-data.md, R/analyse-abstractions/incomplete-mental-model/who-changes-it-without-the-owner.md: the texts of section 3 of the design, byte for byte
- .claude/rules/agent-bodies.md, section 17: write no text field that neither `decide`, a later step nor a finding reads, unless a closed field needs it written first
- T/abstraction-review/ (checks, answer-form, message-text, results and stage-calls tests with their fixtures) and its 3 setup folders under fixtures/, with their question files
- C/scripts/fake-run/ask-fake-shop.mjs, .claude/skills/run-eval/tests/step-grade.test.mjs, C/data/vocabulary.md where a row names a field that leaves

## Requirements

- **E13-REQ-29 — Smallest answer:** Each question shall return the answer of the table *The smallest answer of each question* of the design, 1 fixed word where 1 word answers it, so `found` of PF1, `kind` of UP1 and `writes` and `how` of IM2 leave the answer forms and the question files, `choice` takes 8 words and `isFor` 5, and every `decide`, `when` and `sees` stays as it is (D519).

## Tests to write

- checks.test.mjs: each `decide` gives the same result as before on answers without the 4 fields
- answer-form.test.mjs: an answer that still holds `found`, `kind`, `writes` or `how` is refused as a field that the form does not know
- check-folder.test.mjs: every field name that a shipped question file writes in a code span is a field of the answer of its step or 1 of its fixed values

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-7`
- Must not change: the code review and its judges (INV-10), every function `decide`, every `when`, every `sees`, and the first line of each question file, which the guide holds.
- Fixed by a ruling: D519; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-29 | The 10 question files beside the 4 check files | Each answer is the one of the table of the design, and the diff of the check files touches only `answer` | Read, `git diff` |
| E13-REQ-29 | The `Rule` lines of the evals | 2 quoted sentences stay byte for byte: *yes only where there is a kind and each number, taken alone, is a thing of that kind* and *Then give in `shared` each piece of data that 2 or more writers write, with their numbers* | Read; `check-documents.mjs` in story 10.1 |

Verify: Read each question file against section 3 of the design byte for byte, and search the repository outside held-out files for the 4 names that leave.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, parts 1 to 3
- measure, local, not published — .workspace/reports/2026-12-24-cache-probe.md
- source — docs/records/decisions.md, D495, D519, D522

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- Decision: 2026-12-24 — the texts that stay are `prediction`, `choice`, `isFor`, `part`, `businessQuestion`, the names of `deciders` and `data` of `shared`, because a finding or a later step reads each.
- Decision: 2026-12-24 — a call at low effort thinks before it answers, so a reason field that only repeats this thinking goes. The probe had `found` wrong on 2 of 4 texts and `outside` right on all 4.
- Decision: 2026-12-24 — the 3 fixed answers of `change` keep their words, because `decide` compares them.
- Risk: `which-kind-the-name-says` and `who-changes-it-without-the-owner` decide a result with no text that shows the reason; their wording tests in story 10.3 look at this first.
- Open: a `Rule` line of a held-out file can quote a sentence that changed. The builder writes prompts and never opens these files (E13-REQ-21), so another agent reads the result of `check-documents.mjs` in story 10.1 and corrects such a line.
- 2026-12-24 — written in phase 1 (D495, D519), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 of epic test-evaluate-fix and the graded runs of that epic. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- 2026-12-30 — Open: the acceptance is not met until story 15.24, which was 10.1, and the graded runs of epic test-evaluate-fix for this story are clean. The full checklist ran clean on the released content of 0.80.3, but 15.24 is open and no clean graded run is recorded.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean graded runs and story 15.24, which was 10.1.
