---
id: 32
type: story
title: "Parse code with real parsers"
after: []
refined: false
hitl: false
---

# Parse code with real parsers

## Description

Evaluate parsers that need no native build, such as a WebAssembly tree-sitter, the GraphQL reference parser and the TypeScript compiler API, for size, speed, shipping as plugin dependencies, and the rules each replaces. Land them driver by driver behind the language driver interface.

## Requirements

Verify: Done when the evaluation is written and the maintainer rules on a first driver.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because architecture of the extract step with no measured one-shot cost.
