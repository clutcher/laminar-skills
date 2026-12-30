---
id: 228
type: story
title: "Idea: a question of 1 scale on what divides a folder"
after: []
refined: false
hitl: true
risk: medium
---

# Idea: a question of 1 scale on what divides a folder

## Description

Idea: the review asks of a folder whether it is divided by the business or by the technical layers, such as model, service and facade, beside the generic questions and never in place of them.

## Requirements

Verify: Done when the maintainer has ruled on it: a decisions record entry says no, or a story holds what is wanted.

## References

- source — docs/records/decisions.md, D504, D519, D524
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine, part 1

## Notes

- 2026-12-25: story 10.36 of the initiative review-any-abstraction until now; not scheduled. It held E09-REQ-73 and E09-REQ-74 of that epic.
- It needs first: the key for the scale of a question (story 10.33) and folders with a verdict that the closed run (story 10.40) has not spent.
- The measure: 3 runs on folders divided by the business, folders divided by layers and mixed ones, with estimate, go and measured cost, each run with no conversation behind it and a copy of its prompts. The generic questions must give the same results as without it, and the new question gets its wording-test record.
- A mix of business and technical names alone gives no finding (D519). No rule stands on a name ending, a kind of class or the name of 1 folder (D504).
- Open question: the text of the question, its answer form, and what the answer *technical layers* changes. D519 rules that a mix is a sign and no finding by itself, and D504 that a folder may be divided by what its parts do or by what code they contain. The maintainer rules it with the first numbers, and the question names the book sentence that it rests on (INV-7).
- Waits on the switch of the code review to the new engine (story 2.3 of _bmad-output/.archive/initiative-code-review-on-the-new-engine) because no new question and no new rule join before the switch.
- 2026-12-30 — related: story 8.11 of the initiative one-shot reads this ticket. It stays here and is not taken in.
