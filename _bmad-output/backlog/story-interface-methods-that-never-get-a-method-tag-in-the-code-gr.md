---
id: 127
type: story
title: "Interface methods that never get a method tag in the code graph"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Interface methods that never get a method tag in the code graph

## Description

In the code-graph extract under `plugins/laminar/skills/review/scripts/code/inputs/source/declarations/`, these get no METHOD tag: a Java interface method with an annotation, a multi-line signature or a throws clause; an annotation element; and the trait or interface methods of TypeScript, C#, Go and Rust. The effect is that the review sees no member there. Found while fixing the span of an interface method in story 2.4.

## Requirements

Verify: Done when a script test per language holds a METHOD tag for each of these declarations, and the merge and the render on stored runs differ only in the added members.

## References

- parent — _bmad-output/backlog/backlog.md
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-fix-the-code-graph-span-of-an-interface-method.md, story 2.4

## Notes

- 2026-12-11: filed from story 2.4; status draft.
