---
id: 6
type: story
title: "Design: apply the validator-owner rule to a static helper the change already holds"
parent: epic-release-0-80-0
after: ['1.3']
refined: false
hitl: false
---

# Design: apply the validator-owner rule to a static helper the change already holds

## Description

A check that several domain objects need is owned by a regular validator class that takes the domain object, and no utility class stands in a domain model folder. The designer kept an existing static helper with guard methods as the owner and never weighed a validator. Change `design-decisions.md` and the designing text with a designer A/B.

## Requirements

Verify: Done when a design of such a change names a validator as the owner and the design cases hold.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D339

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, the second skill fault of the last compare run.
