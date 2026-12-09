---
id: 7
type: story
title: "Ask for 1 short sentence as the summary in the 6 simplicity bodies"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Ask for 1 short sentence as the summary in the 6 simplicity bodies

## Description

The 6 simplicity judge bodies ask for a summary of 1 short sentence with no word count, as D154 rules.

## Requirements

- **REQ-01 — No count:** no body under `plugins/laminar/agents/review/simplicity/` shall name a word count for the summary.
- **REQ-02 — Short sentence:** each of the 6 bodies shall ask for a summary of 1 short sentence.
- **REQ-03 — Wording test:** the change shall pass the wording test with its controls before it lands.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | `grep -rn "under 25 words"` over the simplicity bodies | No line | Command |
| REQ-02 | The output rules of the method, class, variable, module, comment and decision bodies | Each asks for 1 short sentence | Read |
| REQ-03 | The wording-test record of the change | Pass with every control | Wording test |

Verify: No body names a word count for the summary, and the wording test passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D154

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because ready and small, but no cause of a kept finding.
