---
id: 112
type: story
title: "Ask a project to set up a type checker where its language can run one"
parent: backlog
after: []
refined: false
hitl: true
risk: medium
---

# Ask a project to set up a type checker where its language can run one

## Description

Where the language of a project can use a type checker, such as mypy or pyright for Python, the plugin asks the project to set it up in the same way as it asks for unit and integration tests, because a type check is a test that the compiler runs. A project may override the ask by its conventions, as a project may already override unit tests for its UI. For plain JavaScript the plugin may suggest a move to TypeScript.

## Requirements

Verify: Done when the plugin asks for a type checker in each language that can run one, a project convention overrides the ask in a test case, and the book's author has confirmed the wording.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- context — docs/records/decisions.md, the rulings of story 2.19 that wait in .workspace/rulings-pending/2026-12-09-story-2-19.md

## Notes

- 2026-12-10: filed from story 2.19 as ruled by the maintainer; status draft.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-47: JSDoc in plain JavaScript scripts is an input for this ticket (a type checker where a language can run one).
