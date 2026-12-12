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

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because architecture of the extract step with no measured one-shot cost)
