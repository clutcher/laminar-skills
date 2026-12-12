---
id: 113
type: story
title: "Check the words of a contract and of type names against the business vocabulary"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Check the words of a contract and of type names against the business vocabulary

## Description

A word that a source system or the writer coins is not a domain word. Check the words of a contract and of the type names of a change against the business vocabulary that the input names, so such a word is not taken as a domain word. The design harness cannot test the reading of names that a change coined, because the judge reads no task of the change there, so this ticket also holds the check of such names in a design case: a case where the change coins a set or a name and a case where the input names it, run in the harness or at $0 on stored design models.

## Requirements

Verify: Done when a case with a coined word in a contract and in a type name is flagged and a case with a word of the business vocabulary is not flagged, both at $0 or in a run of stored material. The check of names that a change coined has a case in each direction in the design harness or on stored models.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19

## Notes

- 2026-12-10: filed from story 2.19 as ruled by the maintainer; status draft.
- 2026-12-11: extended with the check of names that the change coined (C01 of the case table), which the design case run of story 2.19 could not test; no second ticket.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-18: the judge reading of names that the change coined cannot be tested in the harness; test it here.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-41: the State against Status question (F08) waits here.
