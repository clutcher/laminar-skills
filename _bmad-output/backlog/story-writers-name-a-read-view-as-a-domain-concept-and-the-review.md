---
id: 126
type: story
title: "Writers name a read view as a domain concept and the review sees it only beside its query"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Writers name a read view as a domain concept and the review sees it only beside its query

## Description

Story 2.19 changed the code-style texts on types that pretend to be domain objects and tested the writer with an A/B of 7 cases, 6 of which passed. Case 7, a back office that lists 3 million orders by the time of payment, did not pass, and its diagnosis, a critique and 2 extra re-reviews of each change showed 3 things that the A/B does not see.

- **The writers:** with the old and with the new code-style texts alike, writers write a read view named like the domain, such as `PaidOrder`, that only a repository find returns and only a controller reads, and copy it into a response type with the same fields, such as `PaidOrderResponse`. Of 6 runs, 5 wrote such a type, 1 of them nested in the repository, and only 1 asked the order for its payment time instead. The new texts did not move the writers on this shape.
- **The review:** the class judge flags such a view only where its query stands beside it in 1 unit, as with a record nested in the repository, and the same view in a file of its own passes. Its rule on a carrier needs 1 call, so a view that 2 finds return escapes it, and it has no rule for a type named after an order in 1 state.
- **The reading of the A/B:** the writer A/B of the skill test-agent-wording reads its arms by a count of runs that pass the review, which mixes the choice of the writer with the variance of the review. Three reviews of the same `PaidOrderPosition` file, a cursor of a paging query, drew 0 to 2 findings, so the old arm failed 2 of 9 reviews and the new arm 5 of 9 on the same shapes. Comparing the arms shape by shape separates what the writer wrote from what the review said.

A note, not a requirement: the back office task asks for page numbers over 3 million orders, and 3 of 6 writers answered with a position cursor, 3 with an offset. No case grades the choice of page numbers against a cursor at that size.

Ruling, stated as a general fact: the catch-all line of a code-style eval case, which fails the case on any review finding other than a test-needed item, stays, because code written with the code-style skill must draw no review finding.

## Requirements

- **REQ-01 — A read view named for a call:** a type that a call returns with the fields of a thing in 1 state, and that nothing stores or reads again, is named after that call or its result, never as the thing in a state, such as a paid order.
- **REQ-02 — A response that copies a view:** a response type that repeats the fields of a read view of the same fields is not written beside it; the view serves as the result of the call.
- **REQ-03 — Seen in any file:** the class judge sees a read view named like the domain whether or not its query stands in the same unit, and a type that 2 calls return is judged by the same rule as a type that 1 call returns.
- **REQ-04 — Shape by shape:** the writer A/B reads each case by the shapes the writers wrote, per arm, and reads the findings of the review on a shape apart from the count of passing runs.
- **REQ-05 — Variance:** the writer A/B states the variance of the review beside the count of an arm, from re-reviews of the same change, before it ascribes a gap between arms to a text.
- **REQ-06 — Case 7:** case 7 is graded on the shape that a type named for the order in a state carries the result of 1 find, and the catch-all line of the case stays.
- **REQ-07 — Proof by A/B:** each edit of a text of the plugin that these requirements propose passes its A/B by the skill test-agent-wording.

## Invariants & Boundaries

- Must not change: the book, which stays the sole authority; a rule narrower than the book is marked so and belongs to the book's author.
- Must not change: the catch-all line of a code-style eval case, because code written with the code-style skill must draw no review finding.
- Out of scope: the choice between page numbers and a position cursor at 3 million orders, which no case grades.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The back office case, writer runs on the proposed texts | The read view is named after its call and no response copies it | Writer A/B, shape by shape |
| REQ-03 | A read view named like the domain, in its own file, with 1 find and with 2 finds | A finding on the class in both | Class judge A/B and a new review case |
| REQ-04, REQ-05 | The writer A/B report of the 7 cases, with re-reviews of each change | Shapes per arm and the variance of the review stated | The reading rule of the skill test-agent-wording |
| REQ-06 | Case 7 | Graded on the shape; the catch-all line stays | Read of the case |
| REQ-07 | Each proposed edit | Pass | `test-agent-wording` A/B |

Verify: Done when the proposed edits pass their A/Bs by the skill test-agent-wording, and the writer-ab reading rule changes in the maintainer skill so that it compares the arms shape by shape.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- related — _bmad-output/backlog/story-apply-the-book-s-author-s-answers-on-a-copy-kept-for-speed-a.md, story 125, which edits the same class judge and writer texts and needs its own A/Bs

## Notes

- 2026-12-11: filed from the diagnosis of case 7 of the writer A/B of story 2.19 and its critique; status draft. The first reading of the A/B overstated the cleanliness of the old arm; the re-reviews corrected it.
