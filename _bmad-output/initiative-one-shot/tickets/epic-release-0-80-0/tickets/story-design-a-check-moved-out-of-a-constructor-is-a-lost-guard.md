---
id: 11
type: story
title: "Design: a check moved out of a constructor is a lost guard"
parent: epic-release-0-80-0
after: []
refined: true
hitl: false
risk: medium
---

# Design: a check moved out of a constructor is a lost guard

## Description

The design applied the answer of a validator that takes the domain object, but the guard left the constructor of the domain object, so the object can hold a value its column cannot store. A check moved out of a constructor must say who keeps the guard. This also covers the open item of D407, the constructor guard gap. Rank 2 of D407.

## Requirements

- **REQ-01 — Guard owner:** WHEN a design moves a check out of a constructor, the design shall name the owner that keeps the guard.
- **REQ-02 — Stored values:** WHEN the object maps to a stored column, the design shall show that no path stores a value its column cannot store.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: any other rule of the text or the script that this ticket does not name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | A case where a validator outside the model folder takes the domain object and the constructor loses its check | The design names the guard owner, or keeps the guard in the constructor | Design-case run |
| REQ-01 | The existing design cases | They still hold | Design cases |

Verify: A design-case run on a case of that shape names the owner of the lost guard, and the design cases hold.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D407

## Notes

- Decision: 2026-12-07 — D409: this ticket waits on the close of the team-setup initiative, and its order is the ranked order of D407.
- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
- Decision: 2026-12-12 — REQ-02 reads "no path stores a value its column cannot store", because D339 and D345 rule that a column fit is no invariant of the object, so the check may leave the constructor where every path that stores the object calls its owner.
