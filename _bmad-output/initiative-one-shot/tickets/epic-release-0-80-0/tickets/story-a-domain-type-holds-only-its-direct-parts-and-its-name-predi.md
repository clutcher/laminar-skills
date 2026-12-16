---
id: 51
type: story
title: "A domain type holds only its direct parts, and its name predicts each of them"
parent: epic-release-0-80-0
after: [31]
refined: false
hitl: false
risk: medium
---

# A domain type holds only its direct parts, and its name predicts each of them

## Description

When a change needs a fact that another actor's event or process makes, such as the latest scan of a carrier or the state of the polling, the writer puts it into the nearest domain type, such as Shipment, also as a named nested type. The review reports the polling state and, in 4 reviews of 4 writers, never the scan. The book says each field should be a part of what the class name describes, not a detail of a part, and asks whether the name predicts what is inside. This is a story of its own because story 2.32 is about 2 types for 1 thing, and this is 1 type that holds 2 things.

## Requirements

- **REQ-01 — Review cases:** the review evals shall hold 2 fault cases and 1 clean twin of the shape, written under plugins/laminar/evals/review/ in a shop domain.
- **REQ-02 — Faults reported:** WHEN a domain type holds a fact that another actor's event or process makes, the class judge shall report the fault in 10 or more of 12 calls on each of the 2 fault cases.
- **REQ-03 — Clean twin:** WHEN a domain type holds only direct parts that its name predicts, the class judge shall report a finding in at most 1 of 12 calls on the clean twin.
- **REQ-04 — Judge text changes only where it misses:** the class judge text shall change only where its calls miss a fault, and shall hold no exception for 1 code construct.
- **REQ-05 — Writer text:** the code-style writer text shall say that a fact made by another actor's event or process goes into a type of its own that holds the id of the thing, and never into the nearest domain type, also not as a named nested type.
- **REQ-06 — Writer case:** the writer case shipments-show-where-the-carrier-last-saw-them shall pass by the rule of the writer A/B on the new text.
- **REQ-07 — Design question:** the design shall ask of each type it changes whether its name predicts each of its parts.
- **REQ-08 — Design case:** the expected.md of the design case shall forbid the scan in Shipment.

## Invariants & Boundaries

- Must not change: the book, which stays the sole authority; the story rests on its sentence "each field should be a part of what the class name describes, not a detail of a part" and its question whether the name predicts what is inside.
- Must not change: the catch-all line of a code-style eval case.
- Out of scope: 2 types for 1 thing, which story 2.32 holds.
- Out of scope: the reading rule of the writer A/B, which story 2.31 holds; the writer A/B of this story is read by that rule.
- Out of scope: the types of an API schema, which story 2.34 holds.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | The 2 fault cases and the clean twin | The 3 case folders stand under plugins/laminar/evals/review/ | Read of the folders |
| REQ-02, REQ-03, REQ-04 | The class judge on each case, 12 calls each | Each fault reported in 10 or more of 12 calls, the clean twin in at most 1 of 12 | Class judge A/B by the skill test-agent-wording |
| REQ-05, REQ-06 | The writer case shipments-show-where-the-carrier-last-saw-them, old and new writer text | A fail on the old text and a pass on the new text by the rule of the writer A/B | Writer A/B |
| REQ-07, REQ-08 | The design case on a shipment change | The question asked of each changed type, and the scan not placed in Shipment | Design case run, expected.md |

Verify: Done when the class judge reports each of the 2 faults in 10 or more of 12 calls and the clean twin in at most 1 of 12 calls, the writer case shipments-show-where-the-carrier-last-saw-them passes by the rule of the writer A/B on the new text, the design case asks the question of each type it changes and its expected.md forbids the scan in Shipment, and the estimate before and the measured cost after each run stand in the notes.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — story 2.32, the part of its writer text that showed no effect on the carrier case
- related — story 2.31, the reading rule of the writer A/B
- related — story 2.34, the same 2 questions on the types of an API schema
- source — Laminar Software Design, the sentence that each field is a part of what the class name describes, and its question whether the name predicts what is inside
- related — story 2.48, which runs the new eval cases until they are stable

## Notes

- 2026-12-16: filed from the part of story 2.32 whose writer text showed no effect on the carrier case (old text 3 of 3, new text 1 of 1 reported by the review); that part moves here.
- 2026-12-16: the work starts at once with the other change stories; story 2.48 waits on this story, and story 2.31 must be ready when the writer A/B of this story is read.
