---
id: 55
type: story
title: "A count of the calls in memory that LI1 gets on code"
parent: epic-test-evaluate-fix
covers: [E09-REQ-99]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: medium
---

# A count of the calls in memory that LI1 gets on code

## Description

It is known how many calls of each caller LI1 gets on the code cases and how many of them stay in memory.

## Requirements

- **E09-REQ-99 — Calls in memory:** Before the first paid run of LI, the plan on the code cases shall be read at no model cost, and the calls of each caller that stay in memory shall be counted.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-99 | The eval inputs | The count and its places | Script, output read |

Verify: Done when the plan on the code cases gives the calls of each caller, the calls in memory apart, at no model cost.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- A free check of step 0: no model call.
- 2026-12-26, count (E09-REQ-99), the plan on the code cases read at no model cost: LI1 has 10 callers in 8 cases with 29 calls, and 24 of the calls stay in memory, classified by hand, 1 of them by name only.
- 2026-12-26, calls of each caller, all of them / those in memory: `findBerths` 1 / 1, `collectParsableArrivalDatesByBerth` 8 / 8, `exportStandingOrder` 2 / 2, `end_date_statements` 2 / 2, `renew_all` 3 / 2, `PublishDaySailings` 3 / 2, `TicketCountQueries` 3 / 3, `placeOrder` 1 / 0, `CreateInvoices` 2 / 2, `reserveInventory` 4 / 2.
- Evidence, scratch files outside the repository: `node /var/tmp/p2/up1-classes-2/joined/stepZero.mjs`, result in `step-zero.json` beside it; the split into memory and other calls is read by hand from its LI1 messages.
