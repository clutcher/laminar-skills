---
id: 10
type: story
title: "Writers, the design and the review catch a second type of 1 business thing placed as a domain object"
parent: epic-release-0-81
after: []
refined: false
hitl: false
risk: medium
---

# Writers, the design and the review catch a second type of 1 business thing placed as a domain object

## Description

A design, a writer or a change models 1 business thing a second time, from the view of something outside it, and places that type as a domain object although the domain already holds the thing. The miss is on the level of the book. A name promises the thing, but the type holds something else, which is a prediction failure. The parts of a type belong to something that the type never names, which is an unnamed part failure. Where the thing then stands in several types, the result is an incomplete mental model. Where the type belongs, such as an in or out folder, is the place of the fix and never the ground of the finding.

Evidence, with no requirement of its own: 2 forms were measured. In the first, a type holds the details of a library or of a store under a business name. In the second, a type holds the answer of a listing under the name of the thing. The old read view of case 7 of story 2.19, a type named for an order in 1 state that 1 call returns and 1 reader reads, is a third example. A full review and a design with shape runs at 0.79.1 both passed the first form on a real change. The second form appeared in a later design whose plugin version is not confirmed. All of this comes from 1 case followed from start to end: an inherited model with mixed words and types shaped like a library, a clean-up, and then a redesign that removed those types and added new ones of the same sort. So the shop cases of this story must show that the miss is general before any wording changes.

The vocabulary is the same prediction question asked across names: 2 names in 1 change promise 2 things. It is no separate rule. Read for this ticket: no text of the plugin asks whether 2 names mean 1 thing, and the nearest text, in the decision judge, is on 2 types of the change that stand for the same thing and hold most of the same members. Ticket 113 is related, because it checks only whether a word is a business word.

Three possible causes are unproven, and the story tests them at $0 before any text changes. Cause (a): the rule of the class judge on a technology in the domain layer reads the name of the class, so a technology that stands only in the fields passes, and its rule on a carrier needs the type to come from 1 call; reading the judge body shows both wordings, which is a reading and not a proof. Cause (b): the class judge reads 1 class at a time, so it may not see that the domain already holds the thing. Cause (c): the design reads the existing code but has no step that states which things exist, with 1 word each, before it names a type. A question goes with cause (c): does a design that starts from a wrong model question that model, or only rearrange it?

## Requirements

- **REQ-01 — Causes tested first:** the story shall test causes (a), (b) and (c) at $0 on the stored runs before any text of the plugin changes.
- **REQ-02 — General before wording:** the story shall show the miss on shop-domain cases of things other than the measured change before any wording changes.
- **REQ-03 — A start from a wrong model:** the story shall record whether a design that starts from a wrong model questions that model or only rearranges it.
- **REQ-04 — One wording:** the design, writer and review texts shall ask the 2 detection questions of the book of any type, in 1 coherent wording.
- **REQ-05 — Prediction failure:** WHEN the name of a type promises a thing and the type holds something else, the review shall report a prediction failure on that type.
- **REQ-06 — Unnamed part failure:** WHEN the parts of a type belong to something that the type never names, the review shall report an unnamed part failure on that type.
- **REQ-07 — Incomplete mental model:** WHERE the thing stands in several types, the review shall report an incomplete mental model on the thing.
- **REQ-08 — Names across a change:** WHEN 2 names of 1 change promise 2 things, the design shall ask whether 2 things exist.
- **REQ-09 — Place is the fix:** the wording shall give the place of a type as the place of the fix and never as the ground of the finding.
- **REQ-10 — Wherever the type stands:** the review shall report the same finding on a type whether the file of the type stands beside its use or apart from it.
- **REQ-11 — No patch:** no text shall hold an exception for 1 code construct.
- **REQ-12 — Not against the book:** no text shall go against a sentence of the book, and a rule narrower than the book shall wait for the ruling of the book's author.
- **REQ-13 — Both directions:** the eval suite shall hold a shop-domain case for each failure as a finding, and an opposite case where a second type is right.
- **REQ-14 — Case 7:** case 7 shall be graded on the failure and the abstraction it names, and its catch-all line shall stay.
- **REQ-15 — Proof by A/B:** each edit of a text of the plugin shall pass its A/B by the skill test-agent-wording.

## Invariants & Boundaries

- Must not change: the book, which stays the sole authority; a rule narrower than the book is marked so and belongs to the book's author.
- Must not change: the catch-all line of a code-style eval case, because code written with the code-style skill must draw no review finding.
- Not required: a rule that the design asks the user about the name of such a type when the open question is whether the type should exist, because it follows from the same miss.
- Not required: a rule to look at existing code before a type is written, because that reading is already required.
- Out of scope: the reading of the writer A/B shape by shape and the variance of the review, which story 2.31 holds.
- Out of scope: the choice between page numbers and a position cursor at 3 million orders, which no case grades.
- Out of scope: the types of an API schema, which story 2.34 holds by the same 2 questions, so the 2 stories never pull in opposite directions.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-03 | The stored review and design runs of the measured forms, the judge body and the design steps | A verdict for each of the 3 causes and for the question, written before any text edit | Read of the stored runs at $0 |
| REQ-02 | Shop-domain cases of 2 or more things other than the measured change | The miss shows on each case | Read of the stored review runs at $0, or a case run on the go of the person who runs the session |
| REQ-04, REQ-09, REQ-11, REQ-12 | The proposed wording of the 3 texts | 1 wording with no exception, no ground in a folder and no sentence against the book | Read by an independent critic |
| REQ-05, REQ-06, REQ-07, REQ-10 | A shipment or an order type that fails each question, in a file beside its use and in a file of its own | The matching failure on the same abstraction in both | Class judge A/B and review cases |
| REQ-08 | A change with 2 names for 1 thing and a change with 2 names for 2 things | A question on the first and none on the second | Design case |
| REQ-13 | The cases of each failure and their opposite cases | A finding on each failing case and none on each opposite case | Eval suite, both directions |
| REQ-14 | Case 7 | Graded on the failure; the catch-all line stays | Read of the case |
| REQ-15 | Each proposed edit | Pass | `test-agent-wording` A/B |

Verify: Done when the verdicts of the 3 causes stand in the record before the first text edit, the proposed edits pass their A/Bs by the skill test-agent-wording, and the eval suite holds each failure as a finding and each opposite case as clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- source — docs/records/decisions.md, D438, the rules on invented domain types as 1 coherent set built from the cognitive failures
- source — .claude/rules/authority.md, sections 4 and 5
- related — _bmad-output/backlog/story-apply-the-book-s-author-s-answers-on-a-copy-kept-for-speed-a.md, story 125, which edits the same class judge and writer texts and needs its own A/Bs
- related — _bmad-output/backlog/spike-two-types-that-hold-the-answer-of-1-listing-call-a-carrier-t.md, spike 122, the question on 2 types that hold the answer of 1 listing call
- related — _bmad-output/backlog/story-check-the-words-of-a-contract-and-of-type-names-against-the.md, ticket 113, the check of whether a word is a business word
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-the-design-asks-the-2-detection-questions-of-the-book-of-a-s.md, story 2.34
- related — _bmad-output/backlog/story-naming-gaps-that-the-person-raised.md, ticket 141, on several verbs for 1 act in 1 interface
- related — _bmad-output/backlog/tickets.toml, ticket 173, on a name compared with the words that sibling names use
- related — _bmad-output/backlog/story-review-everything-the-plugin-ships-so-that-general-rules-sta.md, ticket 177, which does not make this story wait
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, conversation-2-domain-model.md, facts-code-and-reviews.md, analysis.md and the folder designs/

## Notes

- 2026-12-11: filed as backlog ticket 126 from the diagnosis of case 7 of the writer A/B of story 2.19 and its critique; the first reading of the A/B overstated the cleanliness of the old arm, and the re-reviews corrected it.
- 2026-12-16: reworked around the general miss and moved from backlog 126 into this epic, because the maintainer ruled that the work belongs to the next release, 0.79.3 or 0.80.0, whichever comes next; the plugin is at 0.79.2 and this epic is the next release. The reading of the writer A/B moved into story 2.31.
- Order: this story has no `after` on story 2.31, but the reading rule of story 2.31 must be ready when the writer A/B of this story is read, because that A/B is read shape by shape by that rule. The test of the causes at $0 needs no A/B and may start first.
- Kept from the old requirements as evidence, because they cannot be lifted to the level of the book without losing them: the old REQ-01 held that a type returned by 1 call is named for the call or its result and not as the thing in a state, which is REQ-05 asked of 1 construct; the old REQ-02 held that a response type that repeats the fields of a read view is not written beside it, and the book's rule of mapping at a boundary may allow such a copy at an edge, so it waits for the book's author as an open question.
- Material for the opposite cases of REQ-13, not requirements: a projection interface that the 1 domain type itself implements, and a thing that has its own event.
- Ruling, stated as a general fact: the catch-all line of a code-style eval case, which fails the case on any review finding other than a test-needed item, stays, because code written with the code-style skill must draw no review finding.
- A note, not a requirement: the back office task asks for page numbers over 3 million orders, and 3 of 6 writers answered with a position cursor, 3 with an offset.
- Ticket 173 compares a name with the words that the sibling names of its class use in a narrower sense, and ticket 141 asks for 1 verb for 1 act; neither asks whether 2 names mean 1 thing, so they stay apart and this story reads them first.
- Related spike: story 2.33 asks why a design still offers a type per state where no business rule forbids a field; this story does not wait for it.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
- 2026-12-16: the work starts at once with the other changes; story 2.31 (a prerequisite of story 2.48) must be ready only when the A/B of this story is read, so the reading rule for the writer A/B stands by then.
- 2026-12-16: the section `sameWordTypes` of the code under review lists an existing type only where its name shares a word of the business with the added class and where the change left that type as it was. So the review serves this story only for names that share a word, such as `Order` and `PaidOrder`. A pair with no shared word, such as a delivery window and a delivery slot, and an existing type that the same change edits, rest on the text of the design. The match is not widened now.
- 2026-12-16: the writer text of this story showed no effect on the carrier case: the writer case shipments-show-where-the-carrier-last-saw-them failed 3 of 3 on the old text, and the review reported the same fault on 1 of 1 on the new text. That part, a domain type that holds only its direct parts, moves to story 2.51.
- 2026-12-16 evidence of step 2, state open: the verify line is met only in part; the full eval suite has not run, and the order of the work puts it after the new evals are stable. Commits: 95772fca (class judge, section sameWordTypes), 62e6c956 (values of the constants in a shape run), 7f330a72 (design check new-fact-in-2-types), 1178bc7e (designing.md), 30893003 (code-style text, with the texts of 2.34, 2.42 and 2.51), cases fc2e714f, 2aa39758 and 0ba66b57.
- 2026-12-16 review, old judges, 12 calls per line (step 1.1, $1.09): the paid order as a second type of an order 0 of 12, so the fault is reproduced there; the carrier facts in an outgoing shipment 12 of 12, the loose carrier facts in the schema 12 of 12 and parcel and package in the schema 11 of 12, so the original fault is not reproduced on those 3 lines, they leave the later stages and their sentences rest on the book alone. New class judge (step 3.3, $3.43 and, after the text was repaired, $1.75 and $1.54): PaidOrder 0 to 12 of 12, the clean controls 0 and 0, the copied answer of a partner in the domain 11 to 1 first and 12 of 12 after the repair, all other expected lines at 12 and 12.
- 2026-12-16 design, the case delivery window: the old version fails 3 of 3 ($3.19 for the first run), both types gain the window and no design says they are 1 thing. The text of designing.md alone shows no effect (0 of 2 new runs, $3.82 and $4.21). The check new-fact-in-2-types passes 3 of 3 ($10.57, runs 30 to 32, all end ready) against 0 of 3 on the old version; over 741 stored models it asks in 12, all of this case, and asks no false question, so its reach beyond that case is not shown. The 4 clean twins pass on the new version ($15.90).
- 2026-12-16 not shown: the old writer on the second-type writer cases has no recorded run in the log of 2026-12-16, and the verdicts of the 3 causes are not read here. The story stays open until the full suite passes.
- 2026-12-16 full review suite eval-r801 of 3d796114 (run by the maintainer, $46.13 against $38 planned, no technical failure): 314 of 336 pass; on the 322 cases that eval-r800 also ran it is 301 against 297 (13 newly pass, 9 newly fail). The 9 new failures come from no changed judge body of this release (6 on judges that did not change, on equal code; 3 on changed judges, and the attribution A/B of 96 calls, $1.19, plus 24 more calls, shows no effect of the change: copied paid time in Order 14 of 24 on the old body and 14 of 24 on the new). The cases of this story (the paid order, the outgoing shipment and the schema cases, the clean twins) are not among the 22 failures, so the suite part of the verify line is met for them; the only failing case of this family is shipment-holds-the-latest-scan-of-its-carrier, which belongs to story 2.51 and waits on the maintainer for the nested record. The state stays open: the verdicts of the 3 causes and the writer A/B of the text are not recorded, and the db-scheduler run is not done. Not set to done.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Evidence stands in the earlier notes (class judge, design check, full suite eval-r801 and the later replays); open: the verdicts of the 3 causes before the first text edit, the writer A/B of the text, and the proof in the one-shot run.
- 2026-12-30: left open. Missing: what the notes of 2026-12-16 and 2026-12-18 name: the verify line is met only in part, with no verdicts of the 3 causes read and no later record.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.5, by D526 (a).
