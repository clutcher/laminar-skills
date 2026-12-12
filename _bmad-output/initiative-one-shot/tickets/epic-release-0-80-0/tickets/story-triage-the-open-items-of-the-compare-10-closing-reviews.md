---
id: 18
type: story
title: "Triage the open items of the compare-10 closing reviews"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
---

# Triage the open items of the compare-10 closing reviews

## Description

The closing reviews of the last compare run left 4 findings that escaped every check of the run and 11 that the run caught but left open for the steps its stop skipped. Triage each one: a fault of the plugin that becomes a ticket in general words, a fault of the case, or a finding that holds. The per-item list stands in the project's local notes of the reference case, under `.workspace/projects/<project>/notes/`.

## Requirements

Verify: Done when each of the 15 items has a ruling, and each fault of the plugin stands as a ticket in general words.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- Triage hint (not a decision): the items hold client data, so the ticket names no item.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- 2026-12-12 outcome: done, at no model cost. Each of the 15 items has a ruling below, in general words, because the items hold client data; the per-item names stand in the project's local notes. 4 items escaped every check of the run (A), and 11 were caught by a check of the run and left open because the run stopped before the re-plan or the last convention step (B). 2 new backlog items go to the Product Owner; no item is a fault of the case.
- A, a constant whose name stayed vague after a convention fix moved it into another class: already a ticket, story 2.15 (a convention fix that moves a name checks the name in its new place); open.
- A, a validator that the change created and that keeps the find-a-problem-then-require-none method pair of the helper it replaces, which 3 shape runs judged and did not flag while the closing review raised it: new backlog item, a design eval case that measures this shape before any rule changes, because 1 miss of a judge is no ground for a rule (authority, section 5).
- A, a check that left the constructor of a domain object for 1 service method, so other paths store the object unchecked: already fixed by story 2.11, commit 18a6438b.
- A, configuration keys renamed with the old values silently ignored: already fixed by story 2.12, commit 45677b10; whether such a rename needs a compatibility step is a project convention (authority, sections 7 and 13), and the stored-name check now states the fact and points to the project's conventions.
- B, a variable name that the self-check of a group raised and recorded as a change of the model: no action, because the run caught it and only the stop of the run left it open.
- B, a constant name that the self-check of a group raised and recorded as a change of the model: no action, for the same reason.
- B, an API that exposes a check of a key by the id alone, raised by a group check and the convention check and recorded as a question: new backlog item for the book's author on who owns a check of a part of a domain object where a path holds only its id, shown in a shop case, because the recorded validator-owner ruling names a validator that takes the whole object and is silent on this path.
- B, a factory name against a naming rule of the project: no action, because it is a project convention that the convention check caught.
- B, a factory with 5 parameters, caught by the convention check: no action, because the run caught it.
- B, a field of a queued stored payload renamed: no action for the plugin, because a group check caught it, and story 2.12 (commit 45677b10) states the fact and leaves the compatibility step to the project's conventions.
- B, a decision record of the project that still names a renamed key: no action, because the unfinished last group already changes it.
- B, a null dereference in place of the named failure, caught by a group check here and the stop of a group in the run before: no action, because the run caught it both times.
- B, an adapter folder that imports from a sibling adapter folder: already fixed by story 2.14, commit f1e431f9.
- B, the check of a key by the id on the API, the same defect as the API item above from another review: no action beyond that backlog item.
- B, 2 column limits split between 2 owners by the convention fix that moved 1 of them: already a ticket, story 2.15; open.
