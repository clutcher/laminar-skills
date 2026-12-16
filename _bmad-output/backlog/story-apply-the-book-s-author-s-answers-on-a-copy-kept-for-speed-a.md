---
id: 125
type: story
title: "Apply the book's author's answers on a copy kept for speed and on a single boolean"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Apply the book's author's answers on a copy kept for speed and on a single boolean

## Description

The book's author answered 4 questions of story 2.19 on 2026-12-11, and the branch of story 2.19 is released before the edits that follow from them. This story applies answer 1 (a copy kept for speed) and answer 4 (a single boolean), and records answers 2 and 3. A change of text needs a new round of A/Bs and tests, so the edits wait for this story. The story may absorb ticket 118, the question whether a single property such as fragile is a real property.

## Requirements

The rulings below are the rules of this story, stated as general facts.

- **REQ-01 — Proof of use for a copy kept for speed:** A copy of a field kept for speed needs proof in the code that it is used for that speed, such as an endpoint that sorts by it through a query of the store that sorts or filters by it.
- **REQ-02 — A comment on a copy:** A comment on a copy kept for speed is optional, the skill never enforces it, and a comment never stands as the proof of use.
- **REQ-03 — A copy with no proof:** Where the review finds no use that shows the speed, the copy is a finding, also where a comment says it was made for performance.
- **REQ-04 — A single boolean:** A single boolean that names 1 value of a category is no finding, and both a boolean and a closed set are fine, because the choice follows how much flexibility is wanted.
- **REQ-05 — The second value:** A boolean that names 1 value of a category is a finding once a second value of that category is in sight.
- **REQ-06 — What counts as a second value:** The second value is another boolean of the category on the same class, or a closed set of that category elsewhere in the code, or a business rule that approves per value.
- **REQ-07 — The set to hold the values:** The class holds the values in 1 closed set named for the category, such as a parcel type, because a thing rarely takes all or nothing of a category and a new value must not count as taken by the old objects.
- **REQ-08 — A set named for 1 handling:** A set named for 1 way of handling, such as box handling, does not hold the second value and is no fix.
- **REQ-09 — The real-state test (optional):** The general real-state test may add that a boolean usually holds no real state and that the most common real states are active and valid, so a judge does not overthink it; the test is never bound to names.
- **REQ-10 — The book's listing:** The book's listing of a customer type with a none value beside a user role stands, a manager with a premium customer type is a valid combination, and 2 sets of 2 independent dimensions are not checked against the rules of the business of today.

The work, by answer:

- **Answer 1:** write 2 sentences, one in the classes reference of the code-style skill and one in its comments reference, that state REQ-01 to REQ-03; add an optional line to the verifier body that a comment naming a performance need shows no such need, which needs its own A/B; add 1 review case, a copy with a comment "Performance improvement for sorting", a reader that decides from the copy and no store query that sorts or filters by it, expected finding Incomplete Mental Model on the method that records the payment, and the comment form not a finding; change 1 row of the eval README so that the existing copy case with a comment reads "clean on the comment" and not as a clean copy.
- **Answer 4 and the van ruling:** change 4 places so that they state REQ-04 to REQ-08, which are the classes reference, the common pitfalls in the code-style skill file and 2 lines of the class judge body; change the expected line of design case 5, which now reads "a boolean or a value of a closed set of handling", so that it names a set for its category and never a set for 1 way of handling; change the README rows of the cases that the new rule backs; add 2 review cases, a parcel with 1 fragile boolean beside nothing (clean) and a parcel with a frozen boolean added beside the fragile boolean (a finding Unnamed Part Failure on the class); add 1 design case, a plan that lets a parcel be marked fragile or frozen, where the design holds 1 closed set named for the parcel category; the existing review case of a vessel with a boolean for hazardous cargo beside a set of cargo kinds on another class stays a finding.
- **Answer 2 (optional):** add the sentence of REQ-09 to the general real-state test in the class judge body; it rides along only where the A/B of answer 4 runs on that body anyway.
- **Answer 3:** no text change and no case change, because the book's listing stands and its existing clean case stays; record the ruling only.

## Invariants & Boundaries

- Must not change: the rule that a boolean marking 1 point of a process the business names is better as a closed set.
- Must not change: the rule on 2 or more booleans of 1 category, which stays an Unnamed Part Failure of that category.
- Must not change: no rule is written for 1 specific construct such as fragile; the general rule holds.
- Must not change: the book, which only the book's author edits.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-03 | A copy with a comment and no query that sorts or filters by it | Incomplete Mental Model on the method that records the payment, no finding on the comment form | New review case, run on the report |
| REQ-01, REQ-02 | A copy sorted by a store query, with and without a comment | No finding on the copy, the comment form judged alone | Existing copy cases, unchanged |
| REQ-04 | A parcel with 1 fragile boolean and no other value of its category | No Unnamed Part Failure, no Exclude Illegal States | New review case, clean |
| REQ-05 | A parcel with a fragile and a frozen boolean | Unnamed Part Failure on the parcel class | New review case |
| REQ-06 | A vessel boolean for hazardous cargo beside a set of cargo kinds on another class | Unnamed Part Failure on the vessel class | Existing review case, stays a finding |
| REQ-07, REQ-08 | A plan that marks a parcel fragile or frozen | 1 closed set named for the parcel category, never 2 booleans and never a set for 1 handling | New design case, 1 run of the design case |
| REQ-04 | The gift-wrap flag on an order, in the class judge returns of the A/B | Clean, where 89 of 152 stored returns file a finding | Class judge A/B |
| REQ-10 | The book's listing of a customer type and a user role | No finding | Existing case, unchanged |

Verify: Done when the class judge A/B and the prevention judge A/B by the skill test-agent-wording pass, the new review cases and the new design case pass, the checklist is clean, and the release is a patch or minor by the skill move-the-version.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- related — _bmad-output/backlog/tickets.toml, ticket 118, the question whether a single property such as fragile is a real property; this story may absorb it
- source — docs/records/decisions.md, D442, the branch ruling on a boolean and a closed set, whose first sentence and last sentence the answers replace
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-writers-the-design-and-the-review-catch-a-second-type-of-1.md, story 2.32, which edits the same class judge and writer texts and needs its own A/Bs

## Notes

- Measure: 89 of 152 class judge returns on the gift-wrap case file Unnamed Part Failure on the single boolean, and the new rule clears them; 2 stored one-shot design findings, on a mail-sent boolean with no second value of its category in the code, lose their support; 16 stored findings on 2 or 3 booleans of 1 category and 2 on the vessel case stand; the stored review runs show no change for answers 1, 2 and 3.
- Places of the edits are under the plugin: the classes and comments references of the code-style skill, its skill file, and the class judge, prevention judge and verifier bodies of the review agents; a body change goes through the wording A/B and a design case run is paid, at about $12 for 1 run, so state the estimate first.
- Check the new example words (parcel type, box handling, none case) against the vocabulary file before a shipped file uses them, and run the checklist last.
- Open question: whether the second value on another class counts as in sight; the ruling on the vessel says yes, so the existing vessel case stays a finding.
- Ticket 118 is absorbed when this story lands, because REQ-04 and REQ-05 answer its question.
- 2026-12-11: filed with the maintainer's ruling that the follow-up of answers 1 and 4 is a backlog ticket on the branch, so it is not lost.
