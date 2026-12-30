---
id: 14
type: story
title: "The second round on Unnamed Part Failure and the guide"
parent: epic-step-engine
covers: [E13-REQ-26, E13-REQ-27, E13-REQ-28]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-7, INV-8]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [13]
refined: true
hitl: true
risk: high
---

# The second round on Unnamed Part Failure and the guide

## Description

UP1 also asks whether 1 inner abstraction takes several others as 1 thing and whether the name says a kind of thing that each of them is, and it reads what a field says of the whole and what a contract is (D521). The guide follows, and a new eval document measures the rules. By D522, the checks also give a question to the writer, and IM1 and IM2 ask a second step on the owner. Written, not run. `R/` stands for `plugins/laminar/skills/abstraction-review/`, and `T/` for `.claude/skills/run-checklist/tests/`.

## Files

- R/analyse-abstractions/unnamed-part-failure/UP1.mjs, R/analyse-abstractions/unnamed-part-failure/which-are-used-as-one-thing.md, R/analyse-abstractions/unnamed-part-failure/which-kind-the-name-says.md, R/analyse-abstractions/unnamed-part-failure/what-each-is-for.md, R/analyse-abstractions/unnamed-part-failure/which-belong-to-the-same-part.md, R/reference.md
- plugins/laminar/skills/abstraction-guide/
- R/analyse-abstractions/incomplete-mental-model/IM1.mjs, R/analyse-abstractions/incomplete-mental-model/IM2.mjs, R/analyse-abstractions/incomplete-mental-model/where-else-it-is-decided.md, R/analyse-abstractions/incomplete-mental-model/who-decides-it.md, R/analyse-abstractions/incomplete-mental-model/who-writes-the-same-data.md, R/analyse-abstractions/incomplete-mental-model/who-changes-it-without-the-owner.md, R/scripts/, R/abstraction-model.md (D522)
- plugins/laminar/evals/abstraction-review/<new case folder>/ with document.md, expected.md, held-out.md and expected-abstractions.md, plus README.md and judges/up1.md
- T/abstraction-review/, .claude/skills/run-checklist/scripts/fake-run/

## Requirements

- **E13-REQ-26 — Second round of UP1 (D521):** UP1 shall ask 4 small questions in 2 stages, `whatEachIsFor`, `whichAreUsedAsOneThing` and `whichKindTheNameSays` in stage 1 and `whichBelongToTheSamePart` in stage 2; the guide shall hold the failure question of each in the order purposes, which-are-used-as-one-thing, which-kind-the-name-says, parts; and a new eval document with a held-out part shall measure the rules of D521, its verdicts given by the maintainer.
- **E13-REQ-27 — 3 results (D522):** `decide` shall return nothing for pass, `{ why, cites }` for a finding or `{ consider, cites }` for a question to the writer, and `results` shall keep the questions apart from the findings in `results.json`, `findings.json` and the section `To consider` of the report, where a question is no finding and never blocks.
- **E13-REQ-28 — Owner of a decision and of data (D522):** IM1 shall ask `whereElseItIsDecided` and then `whoDecidesIt`, IM2 `whoWritesTheSameData` and then `whoChangesItWithoutTheOwner`, the second step only where the first finds 2 or more together; each writer shall show every distinct stated text of its writes, and as `asks` its `calls` and `depends` relations to the abstraction itself, to another writer, to each abstraction that encloses the data at any depth or to an abstraction that writes the data, without a `depends` relation to an abstraction that the writer writes or that encloses what it writes; an abstraction and a part of it shall count as 1 decider and as 1 writer, which is the part, and 2 parts of 1 whole as 2.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-5`, `INV-7`, `INV-8`
- Must not change: the code review and its judges (INV-10), and the engine modules, except where D522 needs them.
- Fixed by a ruling: D521 and D522; UP1 has no field that says what is private; phase 1 writes only and runs nothing (D495), so tests are written here and run in story 10.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E13-REQ-26 | The files of this story | 4 steps in 2 stages, the guide lines in their order, the new document with its lines | Read |
| E13-REQ-27 | A decision of `consider` | It stands under To consider and in `considerations`, and in no list of findings | Read, and the tests in story 10.1 |
| E13-REQ-28 | The files of IM1 and IM2 | 2 steps each, the second only after 2 or more together; a writer line with all its texts and its `asks` | Read, and the tests in story 10.1 |

Verify: Read the files against D521, and the new document against the verdicts of the maintainer.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-step-engine/epic-step-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine
- design, local, not published — .workspace/plans/2026-12-24-brief-up1-second-round.md, section The build, over .workspace/reports/2026-12-24-winston-up1-second-round.md
- source — docs/records/decisions.md, D518, D519, D520, D521, D522

## Notes

- Paid runs: none. The builder reads git only and runs no test, build, checklist, fake run or eval (D495); `node --check` on an edited script is allowed.
- 2026-12-24 — written in phase 1 (D495, D521), nothing run. The third round, on the verdicts below, is written: the state is in-review.
- Commits: e8179847, 11b63276.
- Run owed in phase 2: stories 10.1, 10.3, 10.24 and 10.17 of epic test-evaluate-fix. The acceptance of this story is not met until those runs are clean.
- Decision: 2026-12-24 — the maintainer gave the 3 verdicts: the monthly report of the instrument shop is a failure, whose missing part is something like the content of the report; a data model with orders, order lines and customers is right; and an API gateway beside its services is right, because the gateway is a service too.
- Open: IM1 sees only the texts that the extraction returns as a `decision`, and a sentence that says that an abstraction works out the answer comes back as `internals` today. The redesigned extraction must deliver such a sentence as a `decision` before the free trial counts as passed for IM1.
- Decision: 2026-12-24 — D522: a check of the review of any abstraction asks the writer where the document does not settle the answer. The engine, IM1, IM2, their 4 question files, the guide and the writer line are written in phase 1, nothing run.
- Decision: 2026-12-24 — story 13.15 takes `kind`, `writes` and `how` out of the answers of `which-kind-the-name-says`, `who-writes-the-same-data` and `who-changes-it-without-the-owner`; no result of a check changes by its form.
- Decision: 2026-12-24 — each question stands only in its agent file, so the question files in the skill and the generator that this story names are gone (D519).
- Decision: 2026-12-25 — by D521 (f): the questions of UP1 that this file names are replaced by the 5 questions that the epic step-engine lists in its notes; the text above stays as it was written.
- Decision: 2026-12-25 — by D522 (a): IM1 passes where the places state the same answer and nobody is named who makes the decision, so it no longer asks the writer there. It gives a finding only where the answers differ or the text says that 2 or more abstractions each make the decision on their own.
- 2026-12-30 — Open: the acceptance waits for stories 10.1 (now 15.24), 10.3, 10.24 and 10.17 to be clean, and no line records that.
- 2026-12-30 — done by D526 (b): released with 0.80.3. Done as built. The goal of clean results on documents stands in epic most-findings-of-a-document-are-right. The missing record that falls away: the clean runs of stories 10.1 (now 15.24), 10.3, 10.24 and 10.17.
