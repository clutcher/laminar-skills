---
id: 20
type: story
title: "The wording tests of the renamed code review bodies"
parent: epic-test-evaluate-fix
covers: [E09-REQ-10, E09-REQ-11, E09-REQ-12]
after: ["11.9"]
refined: false
hitl: true
risk: high
---

# The wording tests of the renamed code review bodies

## Description

Each code review body that story 11.9 rewrote gets its A/B wording test and record by the skill test-agent-wording.

## Requirements

Verify: Done when each body file that story 11.9 lists has a wording-test record that the commit gate accepts, each with its arms, its estimate and its measured cost, and no body changed after its record.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md
- source — docs/records/decisions.md, D512, D335

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 1 A/B per changed code review body; the 8 stored records cost $1.65 to $11 each, and the body list comes from story 11.9.
- 2 or more A/Bs that start together wait for the go of the person who runs the session.
- 2026-12-30 — Dropped, by D526 (a): the split rewrites these bodies, and D524 (jj) gave the full suite as their record.
