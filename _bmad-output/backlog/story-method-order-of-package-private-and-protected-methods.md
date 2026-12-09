---
id: 82
type: story
title: "Method order of package-private and protected methods"
after: []
refined: false
hitl: false
---

# Method order of package-private and protected methods

## Description

Section 6 of `plugins/laminar/skills/code-style/conventions/java.md` gives these methods no place in the method order, so the design check misses such an order.

## Requirements

Verify: Done when the maintainer rules to widen it and the text follows.

## References

- source — docs/records/decisions.md, D342

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a rule and its form, not a cause of a kept finding.
