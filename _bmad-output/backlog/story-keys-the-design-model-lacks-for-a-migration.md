---
id: 57
type: story
title: "Keys the design model lacks for a migration"
after: []
refined: false
hitl: false
---

# Keys the design model lacks for a migration

## Description

A key for removed libraries, so a test that reads only a removed library gets its step, and a check for an integration test that reaches a later group by a direct call. Touches `design-model.md`, `planMigration.mjs` and the design check.

## Requirements

Verify: Reopens on a writer stop on such a test, or a plan where it happens.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because edge cases and keys drafted ahead of any run that needs them.
