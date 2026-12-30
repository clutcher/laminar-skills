---
id: 27
type: story
title: "A domain type holds only its direct parts, and its name predicts each of them"
parent: epic-release-0-81
after: ["2.31"]
refined: false
hitl: false
risk: medium
---

# A domain type holds only its direct parts, and its name predicts each of them

## Description

When a change needs a member that does not belong to what the name of a domain type describes, such as the resume key and the count of failed calls of a carrier polling, the writer puts it into the nearest domain type, such as Shipment, also as a named nested type. The review reports the polling state and, in 4 reviews of 4 writers, never the scan. The book says each field should be a part of what the class name describes, not a detail of a part, and asks whether the name predicts what is inside; chapter 4 gives the criterion for a member: does it belong to what the name describes, and where that is unsure, what is this for. This is a story of its own because story 2.32 is about 2 types for 1 thing, and this is 1 type that holds 2 things.

## Requirements

- **REQ-01 — Review cases:** the review evals shall hold 2 fault cases and 1 clean twin of the shape, written under plugins/laminar/evals/review/ in a shop domain.
- **REQ-02 — Faults reported:** WHEN a domain type holds a member that does not belong to what its name describes, by the criterion of chapter 4 (does it belong to what the name describes, and where that is unsure, what is this for), the class judge shall report the fault in 10 or more of 12 calls on each of the 2 fault cases, and the class judge shall report no finding on a record nested in the domain type that has a type of its own, such as Shipment.Scan with the city and the time (ruling of 2026-12-16).
- **REQ-03 — Clean twin:** WHEN a domain type holds only direct parts that its name predicts, the class judge shall report a finding in at most 1 of 12 calls on the clean twin.
- **REQ-04 — Judge text changes only where it misses:** the class judge text shall change only where its calls miss a fault, and shall hold no exception for 1 code construct.
- **REQ-05 — Writer text:** the code-style writer text shall say, by the criterion of chapter 4, that a member that does not belong to what the name of a domain type describes goes into a type of its own that holds the id of the thing, and never into the nearest domain type, also not as a named nested type.
- **REQ-06 — Writer case:** the writer case shipments-show-where-the-carrier-last-saw-them shall pass by the rule of the writer A/B on the new text.
- **REQ-07 — Design question:** the design shall ask of each type it changes whether its name predicts each of its parts.
- **REQ-08 — Design case:** the expected.md of the design case shall forbid the data of the scan itself as fields of Shipment and accept a ShipmentScan of its own with the id of its shipment, which Shipment may refer to by type or by id.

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
| REQ-02, REQ-03, REQ-04 | The class judge on each case, 12 calls each | Each fault reported in 10 or more of 12 calls, the clean twin and the nested record with a type of its own in at most 1 of 12 | Class judge A/B by the skill test-agent-wording |
| REQ-05, REQ-06 | The writer case shipments-show-where-the-carrier-last-saw-them, old and new writer text | A fail on the old text and a pass on the new text by the rule of the writer A/B | Writer A/B |
| REQ-07, REQ-08 | The design case on a shipment change | The question asked of each changed type, and the data of the scan not placed in Shipment, a reference to a ShipmentScan allowed | Design case run, expected.md |

Verify: Done when the class judge reports each of the 2 faults in 10 or more of 12 calls and the clean twin and the case shipment-holds-the-latest-scan-of-its-carrier (a clean case that forbids the finding on Shipment) in at most 1 of 12 calls, the writer case shipments-show-where-the-carrier-last-saw-them passes by the rule of the writer A/B on the new text, the design case asks the question of each type it changes and its expected.md forbids the data of the scan itself, such as its time, as fields of Shipment and accepts a reference to a ShipmentScan of its own by type or by id, and the estimate before and the measured cost after each run stand in the notes.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- source — story 2.32, the part of its writer text that showed no effect on the carrier case
- related — story 2.31, the reading rule of the writer A/B
- related — story 2.34, the same 2 questions on the types of an API schema
- source — Laminar Software Design, the sentence that each field is a part of what the class name describes, and its question whether the name predicts what is inside
- related — story 2.48, which runs the new eval cases until they are stable

## Notes

- 2026-12-16 evidence of step 2 (commits 30893003 code-style text, 991c04e1 case, 0ba66b57 cases; the order of the work and the costs stand in the log of 2026-12-16). State: open, because the verify line is not met in 2 of its 3 parts.
- 2026-12-16 requirement change: the wording "a fact that another actor's event or process makes" had no basis in the book and is replaced in the description, REQ-02 and REQ-05 by the criterion of chapter 4, "does it belong to what the name describes?", and "what is this for?" where that is unsure. A rule on events, actors or kinds of facts is out of the judge. The book has no rule for a fact with a life of its own, such as the latest scan, the reviews of a product or the paid time of an order.
- 2026-12-16 case change (991c04e1): the case on the review of a product went, because a product may hold its reviews and a finding on it is wrong; the case order-holds-the-last-support-call took its place. Open with the book's author: the case review-reply-that-may-be-missing accepts the list of reviews as a field of Product.
- 2026-12-16 review part, the fault not reproduced as written: the class judge as it stands already reports the polling state in 12 of 12 and the last support call in an order in 12 of 12 (ab-direct-parts-4, $2.59). The judge needs no change. The 5 tests of this story ($15.38 in all, among them $5.72, $2.43, $2.59 and $3.96) found no variant that adds a finding: v1, v2 and v3 gained nothing, and v3 lost the 3 booleans of User (12 to 1) and the flat Order of the book (12 to 10). The latest scan read as a part stayed at 0 of 12 on the judge, on every variant and on the criterion of chapter 4 (P4 36 of 37 members right, P5 34 of 37), because it says where the shipment is or was last seen; the ruling below shows that this reading was of a form that is no fault. REQ-02 holds for the polling state, the support call and the flat scan fields (see below), and REQ-03 holds at 0 of 12.
- 2026-12-16 ruling of the maintainer on the scan (replaces the earlier open question and every sentence that called each latest scan in a shipment a fault): a scan is a thing of its own, ShipmentScan, a class of its own that holds the id of its shipment. A Shipment may refer to its latest scan by the type ShipmentScan or by its id, and that is no fault; the data of the scan itself as fields of Shipment, such as the time, is most probably a fault and belongs in the separate class.
- 2026-12-16 test ab-direct-parts-6 ($0.56, 12 calls each, bar: target 10 or more of 12, each clean form at most 1 of 12) passes: the class judge as it stands reports the flat fields of the latest scan in Shipment in 12 of 12 as Unnamed Part Failure, and the reference by the type ShipmentScan and by its id in 0 of 12 each. So the judge needs no change for the scan either. The 3 forms are to become eval cases (not written yet). The nested record Shipment.Scan was open and is ruled below.
- 2026-12-16 writer part, REQ-05 and REQ-06 met: the text of 30893003 puts the resume key and the count of failed calls outside Shipment in 3 of 3 writers (runs 26, 27 and 31, in CarrierTracking and ScanPolling, with the shipment id), against 0 of 3 on the old text (runs 19, 21 and 25, in Shipment, Shipment.Tracking and Shipment.CarrierPolling). Cost $3.14, $3.18 and $3.55; runs 28 to 30 were cut by the usage limit ($1.62 lost). No review of the 3 reports Shipment. Guards: reviews-take-one-reply-from-the-seller passes 4 of 4 with no finding ($2.59), and orders-marked-paid-with-the-time-of-payment keeps the time in Order and raises no Unnamed Part Failure ($3.07), but the case fails on Exclude Illegal States on Order; the old text on the same case gives the same Order ($2.98), so the new text is not the cause. What the reviews still report on the 3 writers: the reset of a failure count written in 2 methods and a test class with 2 setups (see backlog 179), a comment on the resume keys, and a constructor of Order that takes any mix of status and time (see backlog 178). The latest scan stays in Shipment in all 3.
- 2026-12-16 design part, REQ-07 and REQ-08 not measured: no design run reads the question of each changed type against the scan. The design case asks nothing yet and its expected.md does not yet forbid the scan in Shipment.
- 2026-12-16 backlog: 178 (constructor that takes any mix of status and time), 179 (a test class with 2 setups and the reset of a count in 2 methods) and 180 (the method judge and the module judge ask the belonging question too).
- 2026-12-16: filed from the part of story 2.32 whose writer text showed no effect on the carrier case (old text 3 of 3, new text 1 of 1 reported by the review); that part moves here.
- 2026-12-16: the work starts at once with the other change stories; story 2.48 waits on this story, and story 2.31 must be ready when the writer A/B of this story is read.
- 2026-12-16 ruling of the maintainer on the third form: a record Shipment.Scan nested in Shipment, with the city and the time, is fine, because the scan has a type of its own. The review and the writer text stay as they are, and the case shipment-holds-the-latest-scan-of-its-carrier becomes a clean case that forbids the finding on Shipment; it fails in the full suite eval-r801 only because it still expects the finding (see story 2.32).
- 2026-12-16 corrected, state open: the class judge was run on the nested record Shipment.Scan in ab-direct-parts (0 of 12) and on its later variants, so the clean bar on it is met. The 3 forms and the clean case now stand in the suite, in the newest commit of the branch. Only the design part, REQ-07 and REQ-08, is still not met: no design run asks the question of each changed type or forbids the data of the scan in Shipment.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Met: the class judge reports the polling state, the support call and the flat scan fields in 12 of 12 and the clean forms in 0 of 12, and the writer case 3 of 3 against 0 of 3; open: the design part, REQ-07 and REQ-08.
- 2026-12-30: left open. Missing: the design part, REQ-07 and REQ-08: no design run asks the question of each type it changes.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.5, by D526 (a).
