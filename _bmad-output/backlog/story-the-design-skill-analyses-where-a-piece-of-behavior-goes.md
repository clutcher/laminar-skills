---
id: 192
type: story
title: "The design skill analyses where a piece of behavior goes"
after: []
refined: false
hitl: true
risk: medium
---

# The design skill analyses where a piece of behavior goes

## Description

The skill `design` takes from the book how to analyse where a piece of behavior goes: a private method of its class, a class of its own, a method of the domain object it reads, or the caller above. The analysis uses general questions about abstractions, their parts and their details.

The raising case, in a shop: a class that places orders offers a public check of whether an address is complete. Public there is a fault. Private there is fine, and a class of its own is fine. A method on the address is an open choice, because what complete means can depend on the use.

## Requirements

- **REQ-01 — Analysis first:** The builder shall record what the book, code-style section 6 with its references, and the design skill already say on placement, before wording.
- **REQ-02 — Written once:** IF a placement rule already stands in code-style, THEN the design skill shall point to it instead of stating it again.
- **REQ-03 — General questions:** The design skill shall decide a place by general questions about abstractions, their parts and their details.
- **REQ-04 — No shortcuts:** The added text shall use no count, no name ending and no list of kinds to decide a place.
- **REQ-05 — Book authority:** Each added rule shall rest on a book sentence.
- **REQ-06 — Book gap:** IF the book does not settle a question, THEN the builder shall write a note for the book's author instead of a rule.
- **REQ-07 — Eval cases:** The design eval suite shall hold cases for each of the 4 places.
- **REQ-08 — Open choice:** The case of the address check shall forbid no design that puts the check on the address.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The analysis and the changed text | No placement rule is stated twice | Read, and check-consistency |
| REQ-03, REQ-04 | The changed text | General questions only | Read |
| REQ-05, REQ-06 | Each added rule and each gap | A book sentence, or a note for the book's author | Read against the book |
| REQ-07 | Design cases, 1 or more for each place | The plan puts the behavior in that place | Design case runs |
| REQ-08 | The shop case of the address check | A public check on the order placing class fails; private or own class passes | Design case run |

Verify: Done when the analysis is recorded, the changed text of the design skill states no rule that code-style already states, each gap of the book stands as a note for its author, the design eval cases for the 4 places pass in a design case run, and check-consistency and the checklist are clean.

## References

- context — plugins/laminar/skills/code-style/SKILL.md, section 6, the 5 fix moves and "A private method or a new class"
- context — plugins/laminar/skills/code-style/references/classes.md, sections 2 to 4
- context — plugins/laminar/skills/code-style/references/methods.md, section 2
- context — plugins/laminar/skills/design/references/designing.md, sections 2 to 4
- context — plugins/laminar/skills/design/references/design-decisions.md, `owners`, key `placement`
- context — docs/records/decisions.md, D339, D504
- related — _bmad-output/backlog/spike-who-owns-a-check-on-part-of-a-domain-object-where-a-path-hol.md, the owner of 1 kind of check
- after — _bmad-output/.archive/epic-belonging-with-siblings/tickets/tickets.toml, story 8, the release of the folder judge and the class judge

## Notes

- Decision: 2026-12-24 — starts after the release of the folder judge and the class judge; the priority stays with the maintainer.
- Open question: whether the book settles when a method on the domain object is right for a check whose meaning depends on the use.
- Cost: design case runs are paid and need the go of the person who runs the session.
