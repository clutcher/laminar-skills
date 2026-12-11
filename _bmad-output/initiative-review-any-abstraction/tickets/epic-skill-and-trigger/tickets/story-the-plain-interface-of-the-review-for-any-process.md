---
id: 3
type: story
title: "The plain interface of the review for any process"
parent: epic-skill-and-trigger
after: ["7.4", "3.2", "4.8"]
refined: false
hitl: false
---

# The plain interface of the review for any process

## Description

The review takes 1 source and writes a run folder with a report for a reader and a findings file for a process, and the steps are listed as plain actions with a construct of 1 host only in parentheses. A caller runs the steps and reads the findings file.

## Requirements

Verify: Done when a process outside BMad calls the review on a fictional document and reads its findings file, and the host-construct check passes on the files of the skill.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR22, NFR5
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-14
- source — docs/records/decisions.md, D435

## Notes

- Open for the party review: AD-14 is PROPOSED: files in, files out, the same steps for any caller, and the workflows need the Workflow tool of Claude Code, named in the compatibility field.
- Open question: how a writer records a reason against a finding of a document, which D273 does not rule for documents (OQ-11), for the maintainer.
