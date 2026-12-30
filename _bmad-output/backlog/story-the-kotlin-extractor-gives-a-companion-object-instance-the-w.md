---
id: 42
type: story
title: "The Kotlin extractor gives a companion-object instance the wrong holder"
after: []
refined: false
hitl: false
---

# The Kotlin extractor gives a companion-object instance the wrong holder

## Description

A shared instance inside a companion object gets the holder of the function above it instead of its class, in the Kotlin tables of the generic driver.

## Requirements

Verify: Done when the field gets its class and the forbidden line of `shared-instance-read-through-its-companion-in-kotlin` is restored.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority medium, drop, because architecture of the extract step with no measured one-shot cost)
- 2026-12-30 — Dropped, by D526 (a): moved to epic-judges-become-small-questions/story 8.12, which repairs the shown name of the constant in the same case.
