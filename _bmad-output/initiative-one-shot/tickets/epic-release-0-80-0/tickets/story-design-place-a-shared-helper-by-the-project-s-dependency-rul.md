---
id: 14
type: story
title: "Design: place a shared helper by the project's dependency rules of every caller"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Design: place a shared helper by the project's dependency rules of every caller

## Description

A shared helper is placed in the folder that the dependency rules of the project allow for every one of its callers. Rank 5 of D407.

## Requirements

- **REQ-01 — Caller rules:** WHEN a design places a shared helper, the design shall place it where the dependency rules of the project allow every caller to reach it.
- **REQ-02 — Named rules:** WHERE the shared helper holds an owner, the design shall name, in the placement of that owner, the dependency rule of each caller that decided the place.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A case with a shared helper and callers under different dependency rules | The helper stands where all callers may reach it, with the rules named | Design-case run |
| REQ-01 | The existing design cases | They still hold | Design cases |

Verify: A design-case run places a shared helper by the dependency rules of all its callers, and the design cases hold.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- Decision: 2026-12-12 — REQ-02 holds for an owner, through its placement, because placement is the only key of the model that carries the reason for a place, and a support that owns no decision has none.
