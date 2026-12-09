---
id: 78
type: story
title: "A code-style rule on libraries"
after: []
refined: false
hitl: false
---

# A code-style rule on libraries

## Description

Use established libraries and those of the framework of the project before own code, and a utility of a library the project already depends on before writing it again, with the reads of the dependencies of the project. Touches `plugins/laminar/skills/code-style/`, the Java and Spring conventions, a check-conventions item and a writer case.

## Requirements

Verify: Done when the rule lands with its writer case.

## References

- source — docs/records/decisions.md, D293

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because a rule and its form, not a cause of a kept finding.
