---
type: epic
title: "The judges of the code review are small questions that hold for any abstraction"
parent: initiative-one-shot
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5]
sources: [docs/records/decisions.md]
after: []
refined: false
risk: high
---

# The judges of the code review are small questions that hold for any abstraction

## Description

The code review runs on the engine of the document review, and it still asks 20 judges with long bodies. This epic replaces them 1 at a time by small questions and a script that joins their answers. The same questions can then judge a class, a folder, a table or a section. Type per Variant is the first judge, because every line of it is stable. It proves the way and not the value. The trial on classes beside it tests the value, before a second judge moves. The evals become stable with this work: each step makes the cases of its judge right before old and new are compared on them (D526 c).

## Outcome

A person who runs the review gets findings that are at least as good as those of the judges, from questions that hold for code and for any other abstraction.

## Invariants

- **INV-1 — At least as good:** IF the new form is not at least as good as the judge on the same cases, on the same stored extract and in several runs, THEN the new form shall not go live (D526 d).
- **INV-2 — 1 judge at a time:** The builder shall switch 1 judge in 1 commit that `git revert` undoes. A question starts on Sonnet and moves to Haiku only where it is as good there (D335). The second look at findings stays until the questions are proven without it (D526 d).
- **INV-3 — The module follows its judge:** WHEN a judge moves, the builder shall clean the module that the step changes and write its row in the ledger of the module fixes (D526 e). The ledger is local, not published: .workspace/reports/2026-12-29-module-fixes-ledger.md.
- **INV-4 — Go before a paid run:** IF a paid run has no go by the spending rules of `.claude/rules/session-work.md`, section 3, THEN the run shall not start.
- **INV-5 — The cases of the judge first:** WHEN the step of a judge starts, the builder shall check each of its cases that fails or changes by the book, correct a wrong case, make a case borderline where the book leaves the answer open, send a fact that a script loses, and ask the maintainer each question that the book does not settle. The builder shall not repair the old judge to make a case stable. The right cases are controls and cases of the new questions (D526 c).

## Done when

- Each judge that this epic moves is replaced, with its counts beside those of the judge, and each other judge stays by a ruling.
- Each case that a story of this epic names is corrected, borderline, right with the new questions, or a known gap with its count.
- The 4 questions that the book leaves open have their rulings in the decisions record, and their cases follow them.
- The trial on classes has its go or its stop in the decisions record.
- Each switch has its wording-test records, and the shape cases of the skill `design` ran for each judge that works on a shape.
- Each module that a switch changed has its row in the ledger, with the counts before and after.

## Boundaries

- Non-goal: a new finding that no judge gives today.
- Non-goal: the documents; owner: epic-most-findings-of-a-document-are-right.
- Touch point: the measure of the whole suite after the last judge; owner: epic-stable-eval-suite.
- Touch point: the skill `design`, whose shape check asks the same judges.

## References

- parent — _bmad-output/initiative-one-shot/initiative-one-shot.md
- source — docs/records/decisions.md, D526, D524, D335
- source — local, not published — .workspace/reports/2026-12-30-plan-of-the-judge-split.md
- source — local, not published — .workspace/reports/2026-12-30-always-failing-cases-by-the-book.md
- source — local, not published — .workspace/reports/2026-12-30-changing-cases-by-the-book.md
- source — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/tickets/story-the-maintainer-answers-the-4-questions-that-the-book-leaves.md, the 4 questions that the book leaves open, with their code and their options
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md
- related — _bmad-output/initiative-one-shot/tickets/epic-judge-split/epic-judge-split.md
- related — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-split-judges-by-failure/epic-split-judges-by-failure.md
- related — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md

## Notes

- Decision: 2026-12-30 — D526: this epic replaces the epics judge-split, split-judges-by-failure and belonging-with-siblings, so 1 plan is left of 3.
- Decision: 2026-12-30 — the stories 7 to 12 stay thin until the trial of story 5 has its result, because a stop of the trial ends the steps on unnamed parts.
- Decision: 2026-12-30 — D526 (c): this epic waits for no other epic. It takes in the open content of the stories 3.13, 3.14, 3.16, 3.17, 3.19 and 3.20, each case in the story of its judge. The 4 questions of story 3.14 are asked in the step of their judge: question 4 in story 7, questions 2 and 3 in story 11, question 1 in story 12.
- Open question: the first judge. Is it Type per Variant, as the plan proposes, although it has only 7 cases? The other choice is the unnamed part on classes at once: it has many cases and real value, but a known gap of about 3 of 12 lists.
- Open question: the stop. If the trial on classes fails after 2 rounds, does the split go on with the design and correctness judges only, or does it end?
- Open question: at least as good. May a new form lose 1 line that the judge finds, where it wins another one or costs much less? The plan says no.
- Open question: the 7 small judges. Do over-extraction, scoped parameters, missing boundary, validate at the boundary, performance of an abstraction, entry boundary and test plan stay as they are, although D526 speaks of the judges as a whole? They are 37 calls of a suite and have too few lines to prove a change.
- Open question: the module fixes. Do they shrink to the files that a step touches, in place of whole modules? D526 (e) says that a module is cleaned when its judge moves, but a judge is a thin slice through 4 or 5 packages of the ledger. INV-3 holds as it is written until the answer.
- Open question: leaving a judge out. May the second class judge go with no replacement, if a count shows that at most 2 of 44 cases need it?
- Measured ground, 2026-12-30: on classes the second judge alone finds 1 or 2 of 44 cases; on folders both judges are needed. On Sonnet the split saves little, and no Haiku flow equals a judge on names or on unnamed parts in code so far.
- Assumption: the plan of the order is the work of 1 reader, and no second person has checked it.
