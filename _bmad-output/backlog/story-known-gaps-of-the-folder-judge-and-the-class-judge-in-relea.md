---
id: 195
type: story
title: "Known gaps of the folder judge and the class judge in release 0.80.1"
after: []
refined: false
hitl: true
risk: medium
---

# Known gaps of the folder judge and the class judge in release 0.80.1

## Description

The review of 0.80.1 misses the unnamed part of some folders and classes, or does not find it each time, and it still reports some clean cases. Each of these cases stands here, without those that stories 193 and 194 hold.

The expected finding on a folder is missed, or is not found each time:

| Case | Count on 2026-12-24 |
| --- | --- |
| seat-choice-loose-beside-the-ticket-sale-of-a-cinema | the module judge finds it in 3 of 12 calls |
| subfolder-that-names-a-kind-of-its-parent, the finding on `hives` | 0 of 5 suite runs |
| remote-services-beside-the-service-folder | 0 of 2 suite runs |
| voucher-command-arrives-among-the-commands-of-a-shop | 0 of 2 suite runs |
| remote-insurance-check-beside-the-rental-creation-service | the module judge of the inner abstractions finds it in 2 of 12 calls |
| crew-and-hull-checks-loose-beside-a-course-check | the same judge finds it in 10 of 12 calls, and 1 of 4 suite runs on the text in force |

The expected finding on a class is missed, or is not found each time:

| Case | Count on 2026-12-24 |
| --- | --- |
| join-beside-the-lookups-of-its-class | 0 of 1 suite run |
| boolean-names-one-value-of-a-category, the approval on `Vessel` | 0 of 1 suite run |
| retry-fields-loose-on-a-polling-state | each of the 2 class judges finds it in 0 of 12 calls |
| air-shipping-rule-on-the-product | each of the 2 class judges finds it in 5 of 12 calls |

A judge still reports a clean case at times:

| Case | Count on 2026-12-24 |
| --- | --- |
| show-narration-and-projector-in-folders-of-their-own | the module judge reports it in 5 of 12 calls, where the body of 0.80.0 did in 9 |
| held-order-status-in-business-words | the class judge reports it in 2 of 5 suite runs, and the body of 0.80.0 did in 3 of 12 calls |
| order-summary-that-the-order-implements | the class judge of the inner abstractions reports it in 2 of 4 suite runs, all on the text before its last change |

## Requirements

- **REQ-01 — Diagnosis:** The builder shall diagnose each listed case from its stored answers by the skill test-agent-wording.
- **REQ-02 — General questions:** A change of wording shall ask a general question of the book.
- **REQ-03 — No case rule:** The changed text shall hold no rule for 1 case.
- **REQ-04 — Outcome:** Each listed case shall be right in 10 or more of 12 calls, or a decisions record entry shall say that the gap stays.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Each listed case | 1 sentence that says where the answer went wrong | Read the stored answers |
| REQ-02, REQ-03 | Each changed body | General questions only | Read, and the A/B record |
| REQ-04 | Each listed case, 12 calls | The count, or the decisions record entry | The A/B record, read |

Verify: Done when each listed case has a diagnosis from its stored answers, and each case is either right in 10 or more of 12 calls or a decisions record entry says that the gap stays.

## References

- source — plugins/laminar/evals/README.md, section Known gaps
- related — epic-belonging-with-siblings

## Notes

- 2026-12-24: filed; not scheduled.
- Cost: the runs are paid and need the go of the person who runs the session.
