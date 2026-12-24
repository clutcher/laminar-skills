---
id: 197
type: story
title: "Declarations that the design check reads wrong or not at all"
parent: backlog
after: []
refined: false
hitl: true
risk: low
---

# Declarations that the design check reads wrong or not at all

## Description

The design check finds the declaration of a method in the current code by a text pattern that reads type parameters. It reads some text that holds no type parameters as type parameters, and it does not read 4 forms of a declaration.

The place of each form is `plugins/laminar/skills/design/scripts/migration/CurrentTree.mjs`.

| Form | What the check does |
| --- | --- |
| A comparison with a later closing angle bracket before a parenthesis, such as `count < limit and total > (limit)`, also over several lines in a language with no semicolon | Reads it as type parameters |
| Text in JSX, such as `address <br />({email})` | Reads it as type parameters |
| Type parameters with more than 3 pairs of brackets one inside the other within their outer brackets | Does not read them |
| Type parameters that hold a semicolon, such as `<T extends { a: string; b: number }>` | Does not read them |
| The type parameters of Go, which stand in square brackets | Does not read them |
| A Swift declaration with a return type such as `-> [String]`, which pull request 5 names as outside it | Does not read the declaration |

Measured on 2026-12-24 on 2,460 files of public repositories, 47,350 names: the reading of type parameters of release 0.80.2 loses no match and gains 658, and about 10 of the groups that it reads are false.

## Requirements

- **REQ-01 — Each form:** Each form of the table shall have a test, or a decisions record entry shall say that it stays.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Each form of the table | The test passes, or the decisions record entry stands | The tests of the review scripts |

Verify: Done when each form has a test, or a decisions record entry says that it stays.

## References

- parent — _bmad-output/backlog/backlog.md
- source — plugins/laminar/skills/design/scripts/migration/CurrentTree.mjs
- related — issue 4 and pull request 5 of clutcher/laminar-skills

## Notes

- 2026-12-24: filed; not scheduled.
