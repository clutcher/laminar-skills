---
id: 11
type: story
title: "The design asks the 2 detection questions of the book of a schema type, and the review answers them the same way"
parent: epic-release-0-81
after: []
refined: false
hitl: false
risk: medium
---

# The design asks the 2 detection questions of the book of a schema type, and the review answers them the same way

## Description

Ruling, stated as a general fact: a type of an API schema represents the domain for a query, so it is designed and judged by the same rules as a domain class, and no rule set of its own stands for 1 schema language. On 1 real change, the published designs named only classes of the code as owners and entries and no schema type, while the reviews did judge the schema types. Whether a shape run took the schema file as input is not known.

The story rests on 2 failures of the book and its 2 detection questions. Prediction failure asks "Does my prediction from the name match what happens inside?". Unnamed part failure asks "Does each operation belong to what the name describes?". The design asks both of a schema type and its fields as of any abstraction, and the review answers them in the same way.

## Requirements

- **REQ-01 — First step at $0:** the story shall list how the design model, the shape model, the shape prepare and the render treat a schema file before any text changes.
- **REQ-02 — Existing cases listed:** the story shall list the eval cases that already hold a schema, so no case is written twice.
- **REQ-03 — Prediction question:** the design shall ask of each schema type it adds or changes whether the prediction from its name matches what it holds.
- **REQ-04 — Part question:** the design shall ask of each field of such a type whether it belongs to what the name of the type describes.
- **REQ-05 — Same answer:** the review shall report a prediction failure or an unnamed part failure on a schema type by the same questions as on a domain class.
- **REQ-06 — One schema:** the design and the review shall hold the schema types of 1 change as the same abstractions.
- **REQ-07 — No rule of its own:** no text shall hold a rule for 1 schema language, or a list of forbidden types, queries, fields, states or library words.
- **REQ-08 — Model form only if needed:** a text shall add a form to the design model for a schema type only where the first step shows that the model lacks it.
- **REQ-09 — Cases for each failure:** the eval suite shall hold a design case and a review case in a shop domain for each of the 2 failures on a schema.
- **REQ-10 — Clean twins:** each such case shall have a clean twin whose names predict and whose every field is a part of what its type names.
- **REQ-11 — Failure and abstraction:** a case shall expect the failure and the abstraction, and never a fixed form of the fix.
- **REQ-12 — Clean case for a query:** a schema type that represents a domain type for a query shall draw no finding as a second domain type.
- **REQ-13 — Estimate and go:** each paid run shall state its estimate first and wait for the go that the session-work rules ask.
- **REQ-14 — Proof by A/B:** each edit of a text of the plugin shall pass its A/B by the skill test-agent-wording.

## Invariants & Boundaries

- Must not change: the book, which stays the sole authority; a rule narrower than the book is marked so and belongs to the book's author.
- Out of scope: the question of a type per state, which story 2.33 holds.
- Out of scope: the word that is right for a thing, which stays with the project; a case asks only for 1 word for 1 thing.
- Out of scope: a schema written in a document, which story 3.1 of the initiative review any abstraction holds.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The design and review texts and scripts, and the eval suite | A list of how a schema file is treated and of the existing cases, in the Notes | Read at $0 |
| REQ-03, REQ-04, REQ-06 | A design of a change that adds a schema type | The model holds the type and its fields, and both questions are asked of them | Design case |
| REQ-05 | A review of the same change | The same failures on the same abstractions | Review case |
| REQ-09, REQ-10, REQ-11 | A schema of a shop domain for each failure, with its clean twin | A finding on the failing case and none on its twin | Eval suite, both directions |
| REQ-12 | A schema type that represents a domain type for a query | No finding | Review case, clean |
| REQ-07, REQ-08, REQ-14 | Each proposed edit | Pass, with no rule of its own for a schema language | Read by an independent critic, `test-agent-wording` A/B |

Verify: Done when the first step lists what exists at $0, the design asks both questions of a schema type, the review answers them the same way, each failure has a case with a clean twin in a shop domain, and each text edit has passed its test-agent-wording A/B.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- source — .claude/rules/authority.md, sections 4 and 5
- source — docs/records/decisions.md, D438
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-writers-the-design-and-the-review-catch-a-second-type-of-1.md, story 2.32, which this story never pulls against
- related — _bmad-output/backlog/story-forms-the-design-model-does-not-hold.md, ticket 66, whose schema-language part moves here
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-extraction-and-coverage/tickets/story-every-part-form-of-a-markdown-document-enters-both-trees.md, story 3.1, which holds a schema written in a document
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/spike-find-why-a-design-still-offers-a-type-per-state-where-no-bus.md, spike 2.33
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, conversation-1-schema.md, facts-code-and-reviews.md and analysis.md

## Notes

- 2026-12-16: filed by the maintainer's ruling for the next release.
- Read at $0 for this ticket, to be confirmed by the first step: the design model and the shape model hold no word on a schema file. The design check reads a GraphQL file only as a file that holds data by name. The review scripts hold a GraphQL language driver, a class finder for it and an entry-boundary walk over schema types across applications.
- Existing cases whose subject is a GraphQL schema: the review cases `availability-schema-with-misnamed-additions` and `availability-input-widened-with-pricing-values`. No design case holds a schema. Other cases carry a schema file inside a larger diff, so the first step checks whether they test a schema type: the review cases `returned-case-added-at-one-service`, `partner-store-id-tested-in-a-frontend-across-an-entry-boundary`, `refundable-question-on-the-return`, `refundable-flag-computed-beside-the-return-status`, `hire-quote-types-copied-per-craft`, `decision-across-an-entry-boundary-on-imported-constants` and `decision-and-free-text-code-across-an-entry-boundary`, and the code-style case `returns-shown-as-refundable-on-the-shop-page`.
- Material for writing cases, not requirements and not the expected wording of a finding: the real change showed several words for 1 thing, a thing split by its outcome, loose fields of a part that the type never names, and the words of a library or a store in the contract.
- The overlap with ticket 66 and story 3.1: ticket 66 still names a schema language such as GraphQL, and this story takes that part; the part of 66 on a schema written in a document went to story 3.1, which extracts table and column items from a document, so the 2 stories do not overlap.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
- 2026-12-16 evidence of step 2, state open, verify not met: commit 34599836 makes the design check ask no copy question on a schema type that stands beside its domain object (script test design-domain-object-copies, $0). The original fault is not reproduced: the GraphQL case deliveries-of-an-order passes on the old version ($2.29), because the schema says shipment everywhere and holds the carrier in a type of its own, so the case closes and proves nothing for this story; the old review judges show no fault on the schema lines either (loose carrier facts 12 of 12 found, parcel and package 11 of 12). What still proves the story: a case in a shop domain that the old design fails on a schema type, with its clean twin, and the A/B of each text edit; none stands.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Open: a case in a shop domain that the design fails on a schema type, with its clean twin, and the A/B of each text edit.
- 2026-12-30: left open. Missing: the A/B of each text edit and a case that reproduces the original fault; no later record than the note of 2026-12-18.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.5, by D526 (a).
