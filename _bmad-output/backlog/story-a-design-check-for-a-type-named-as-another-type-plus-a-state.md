---
id: 114
type: story
title: "A design check for a type named as another type plus a state word outside 1 parent type"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A design check for a type named as another type plus a state word outside 1 parent type

## Description

A design check that flags a type whose name is another type plus a state word, outside 1 parent type. Measured on 179 stored design models it flagged 2, both legitimate business types, so its precision was 0 of 2, and its recall is not measurable today. It waits for a set of labelled cases before it is built.

## Requirements

Verify: Done when a set of labelled cases exists, the check run on it states its precision and recall, and the check is built only if both are acceptable to the maintainer.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19

## Notes

- 2026-12-10: filed from story 2.19 as ruled by the maintainer; status draft; it waits for a set of labelled cases.
