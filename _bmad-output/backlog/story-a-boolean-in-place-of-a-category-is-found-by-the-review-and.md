---
id: 269
type: story
title: "A boolean in place of a category is found by the review and named in the guide"
parent: backlog
covers: [E09-REQ-10, E09-REQ-11, E09-REQ-12, E09-REQ-59, E09-REQ-60, E09-REQ-61]
okrs: []
invariants: [INV-5, INV-7, INV-10, INV-12]
context: [plugins/laminar/evals/code-case-line-notes.json, plugins/laminar/evals/README.md]
after: []
refined: false
hitl: true
risk: high
---

# A boolean in place of a category is found by the review and named in the guide

## Description

The review of any abstraction gets a check of its own that finds a boolean where the business has a category, or a boolean that says what happened. A named value, or a set of named values, belongs there: 3 booleans for the kinds of a customer become 1 customer type, and a boolean that says a mail was sent becomes the set of the mails that were sent. The skill `abstraction-guide` gives the same rule, so a person or an agent that writes a design, such as an architect, makes the right choice before the review.

The generic questions on a misleading name and on a part with no name do not measure this, so it waits until they hold on the code cases (D521 m, q). A person does part of the work: the book's author rules the part that the book does not state, and the person who runs the session gives the go for each paid run.

## Requirements

- **E09-REQ-59 — Boolean in place of a category:** WHEN a boolean names 1 value of a category of the business, the review shall give a finding on the abstraction that holds it.
- **E09-REQ-59 — Boolean that says what happened:** WHEN a boolean says what happened, the review shall give a finding on the abstraction that holds it.
- **E09-REQ-59 — 1 problem, 1 finding:** IF several booleans of 1 abstraction name values of 1 category, THEN the review shall give 1 finding that names each of them.
- **E09-REQ-60 — Real state stays:** IF the 2 values of a boolean are all that the business names for a property of the thing itself, THEN the review shall give no finding on it.
- **E09-REQ-61 — The guide gives the rule:** The skill `abstraction-guide` shall say when a named value or a set of named values takes the place of a boolean.
- **E09-REQ-61 — The guide gives the limit:** The skill `abstraction-guide` shall say when a boolean stays.
- **E09-REQ-61 — The source of each part:** The skill `abstraction-guide` shall mark each part of the rule that the book does not state as the review's own.
- **E09-REQ-10 — Record after a change:** IF a question of the check changes after its wording-test record, THEN the record shall be made again.
- **E09-REQ-11 — Go first:** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate:** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-7` (book only), `INV-10` (code review unchanged), `INV-12` (paid runs within limits)
- Must not change: the lines of the test cases, which stay as they are for the code review.
- Must not change: the texts of the code review and of the skill `code-style` on a single boolean, which backlog ticket 125 owns.
- Out of scope: a boolean parameter that chooses between 2 operations. It is another pattern of the book, *Boolean Parameter Splitting*.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-59, a category | The expected lines that `code-case-line-notes.json` leaves out with the reason that names this check | 1 finding on the class of each line, with the booleans of the line | Graded run on the code cases |
| E09-REQ-59, what happened | `mailSent` of `cancel-answer-holds-a-sent-mail-flag` | A finding on the boolean, apart from the finding on the name of the type | Graded run on the code cases |
| E09-REQ-59, clean twins | `cancel-result-names-the-mails-it-sent`, `category-held-as-two-enums`, `product-answers-a-question-on-its-own-conditions` and the twins that this story writes | No finding of this check | Graded run on the code cases |
| E09-REQ-60 | `customer-active-as-a-real-state` and `gift-wrap-flag-on-an-order`, the forbidden lines left out with the same reason | No finding of this check | Graded run on the code cases |
| E09-REQ-61 | The text of the guide | The rule, its limit, the book sentence and the mark of the review's own | Read by a reviewer, and the check of the book quotes |
| E09-REQ-10 | Each question of the check | A wording-test record that the commit gate accepts | Commit gate |
| E09-REQ-11, E09-REQ-12 | Each paid run | Its estimate, its go and its measured cost are recorded | Read of the record |

Verify: Done when the check finds every expected line that `code-case-line-notes.json` leaves out for it and the boolean of `cancel-answer-holds-a-sent-mail-flag`, reports nothing on their clean twins and on the clean lines left out for it, and the guide holds the rule with its book sentence and the mark of the review's own where the book is silent.

## References

- parent — _bmad-output/backlog/backlog.md
- analysis — _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, sections 1 and 4: how a question is measured, and which ways to ask fell
- source — docs/records/decisions.md, D521 (m), (q) and (r), D442, D465
- source — the book, *The Common Pitfalls*, *Enums Over Boolean Flags*
- source — plugins/laminar/skills/code-style/references/classes.md, section 6
- related — _bmad-output/backlog/story-apply-the-book-s-author-s-answers-on-a-copy-kept-for-speed-a.md, the texts of the code review and of `code-style` on a single boolean

## Notes

- Starts when the generic questions and the decision hold on the code cases (D521 m), which story 10.40 shows.
- It also waits for story 15.15, because its questions take their ids and their place in the new scripts.
- What rests on the book: "a boolean field that represents a domain category should become an enum that makes valid states explicit". The limit rests on the book too: "`isActive` and `isValid` describe a real state of the object, not a category".
- What is narrower than the book: a boolean that names 1 point of a process, by section 6 of the classes reference of `code-style`. A boolean that says what happened, such as whether a mail was sent, stands in D521 (q) and in no sentence of the book.
- Open question: the book's author rules whether a boolean that says what happened may be a rule of this review, because INV-7 lets a check rest only on the book or on a recorded ruling of the book's author.
- Source conflict: D442 gives no finding on 1 boolean with no second value of its category in sight, and backlog ticket 125 counts a mail-sent boolean among the findings that lose their support, while D521 (q) counts a boolean that says what happened as a matter of this check. A ruling settles it before the check is written.
- Source conflict: D465 puts the forms of code, such as a boolean argument, into the code conventions and not into the review of any abstraction, while D521 (q) makes this check part of the epic. A ruling says whether the check is a laminar rule or a code convention, because a project may turn off only a convention.
- Assumption: the check also reads the fields of a data model in a document, because an architect writes those and not code.
- These cases have no clean twin yet, so this story writes 1 for each: `active-flag-for-an-order-at-the-payment-page`, `boolean-names-one-point-of-a-parcel-process`, `boolean-names-one-value-of-a-category`, `customer-kind-booleans-checked-in-the-constructor`, `flag-set-read-in-three-conditionals`, `lifecycle-flags-with-a-guard` and `two-booleans-of-one-certification-group`.
- `thing-type-holds-whether-its-mail-was-sent` stays with the generic questions, because its line rests on whose field it is and not only on the boolean.
- Its questions get their ids and their place in the script of a failure by D524. Which failure holds them is settled with the source conflicts above.
- Decision: 2026-12-25 — phase 1 builds the engine without this check. It stays in phase 2, after the generic questions hold on the code cases, and its source conflicts wait for a ruling.
- 2026-12-30 — moved from epic-test-evaluate-fix 29 by D526 (a), and its older waits are removed: the guide asks the question already; the check waits until the small questions hold on code (story 8.5). Story 3.16 repairs the 1 case of the code review.
