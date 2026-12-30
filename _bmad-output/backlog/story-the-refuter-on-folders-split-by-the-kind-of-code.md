---
id: 194
type: story
title: "The refuter refutes true findings on folders split by the kind of code"
after: []
refined: false
hitl: true
risk: medium
---

# The refuter refutes true findings on folders split by the kind of code

## Description

The refuter refutes 59 of 60 calls on true findings of folders split by the kind of code, and only the verifier keeps them, so the cart and the voucher beside the checkout service are lost in 2 of 12 calls. A first new text of the rules cured that and let more wrong findings through, so it was not adopted.

The refuter and the verifier read the section *Module rules* of `judge-module.md`, and not its section *How to work*. The question which choice the folder made, what its children do or what code they contain, stands only in *How to work*. So the refuter answers that a cart and a voucher are for the checkout and are direct parts of it, and it calls the domain objects a grouping by the kind of code and no part.

Each row holds 12 calls of the refuter and, where it refutes, of the verifier. A finding survives where it is not rejected:

| Stored finding | Present rules | Measured text |
| --- | --- | --- |
| true: cart-and-voucher-beside-the-checkout-service | 10 | 12 |
| true: patient-and-ward-beside-the-admission-service | 12 | 12 |
| true: order-line-arrives-beside-an-older-order | 12 | 12 |
| true: consignment-folder-holds-types-and-service | 12 | 12 |
| true: order-module-split-into-app-in-out, the app folder | 12 | 12 |
| wrong: show-narration-and-projector-in-folders-of-their-own | 12 | 12 |
| wrong: a repository above a model folder | 0 | 2 |
| wrong: a chooser beside the folder of its channels | 0 | 0 |
| wrong: the repository of an order | 0 | 5 |
| wrong: the repository of an appointment | 0 | 12 |
| wrong: the repository of a payroll | 0 | 12 |
| wrong: the facade and the repository of a payroll | 0 | 1 |
| all true findings | 58 of 60 | 60 of 60 |
| all wrong findings | 12 of 84 | 44 of 84 |

The measured text is 1 entry more in *Derived patterns* of *Module rules*:

> Unnamed Part Failure: derived from the rule that "at each step the question returns: what they do, or what code they contain?": the parts of 1 folder are all named by 1 answer to that question, because it is "one choice at each step", and the children show which choice the folder made. A word that only software developers know names the code and not what happens in the real world. Where the name of one child holds such a word, also beside a word of the business, the folder chose what code they contain: ask of every child what code it contains, and those with the same answer stand under the same part, so each of them is a detail of that part, also the one whose name is closest to it. Only where every child stands under the same part, that part is the whole.

With this entry, the verifier keeps wrong findings on a flat folder of 1 facade, 1 service, 1 repository and 1 domain object. The judge named only the repository as a detail, and the rules clear it, because it stands alone for its part. But the verifier now says that the facade and the service are 2 pieces of the business logic, a part that no folder names, and it keeps the finding on that new ground.

## Requirements

- **REQ-01 — True findings:** A changed text shall let the 5 true findings survive in 58 or more of 60 calls, with the cart in 11 or more of 12.
- **REQ-02 — Wrong findings:** A changed text shall let the 7 wrong findings survive in 12 or fewer of 84 calls.
- **REQ-03 — Same ground:** IF the rules clear every child that the finding names as a detail, THEN the verifier shall not keep the finding on other children.
- **REQ-04 — The judge unchanged:** WHEN the rules change, the module judge shall find the 5 folders and report the clean folders as often as before, because it reads the same section.
- **REQ-05 — General question:** The changed text shall ask a general question of the book and hold no rule for 1 case.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The 12 stored findings, 12 calls each | The 2 counts | The A/B record |
| REQ-03 | The 4 wrong findings on a repository alone for its part, 12 calls each | No verdict that keeps the finding by the facade and the service | Read of the stored verdicts |
| REQ-05 | The changed section | 1 general question, with no name of a case | Read |
| REQ-04 | The 5 folders and the clean folders of the table, 12 calls each | The counts beside those of the present text | The A/B record |

Verify: Done when a changed text of the rules that the refuter and the verifier read is measured on the 12 stored findings at 12 calls each, true findings survive in 58 or more of 60 and wrong ones in 12 or fewer of 84, or a decisions record entry says that the present rules stay.

## References

- context — .claude/skills/test-agent-wording/records/2026-12-24-judge-module-narrowed-whole.md
- context — plugins/laminar/agents/review/simplicity/judge-module.md
- related — _bmad-output/backlog/story-class-eval-cases-that-fail-on-a-newer-model.md

## Notes

- 2026-12-24: filed; not scheduled.
- What brings it back: a real review that loses a true finding on a folder split by the kind of code, or a suite that loses the cart, the patient, the order line, the consignment or the app folder at the verify stage in 3 or more of 12 calls after the module judge raised it.
- The judge reads the measured text as well as the refuter. On the 5 folders it raises 58 of 60 calls with it, and on 5 clean folders it raises only the planetarium, 3 of 12 calls.
- Cost: the measurement of 2026-12-24 took $18.99. A new one is paid and needs the go of the person who runs the session.
- 2026-12-30 — related: stories 3.19 and 8.11 of the initiative one-shot reads this ticket. It stays here and is not taken in.
