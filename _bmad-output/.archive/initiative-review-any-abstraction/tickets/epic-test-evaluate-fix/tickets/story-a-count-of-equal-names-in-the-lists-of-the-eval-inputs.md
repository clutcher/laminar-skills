---
id: 54
type: story
title: "A count of equal names in the lists of the eval inputs"
parent: epic-test-evaluate-fix
covers: [E09-REQ-98]
okrs: []
invariants: [INV-12]
context: []
after: []
refined: true
hitl: false
risk: medium
---

# A count of equal names in the lists of the eval inputs

## Description

It is known how often 1 list holds the same name 2 times, because an answer by name then reads as 1 entry.

## Requirements

- **E09-REQ-98 — Equal names:** Before the first paid run, a script shall count the lists of the eval inputs that hold equal names, at no model cost.

## Invariants & Boundaries

- Binding invariants: `INV-12`
- Must not read: the closed half of the code cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-98 | The eval inputs | The count and its places | Script, output read |

Verify: Done when the count and the places stand in the notes, at no model cost, and each case that needs a fix has a ticket.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements

## Notes

- A free check of step 0: no model call.
- 2026-12-26, count (E09-REQ-98), a script at no model cost: code, 3 of 214 lists hold equal names, all of them lists of called names in method bodies, and no class list does; eval documents, 0 of 227 lists.
- 2026-12-26, places: `findBerths` of `comment-above-a-wrapped-method-head` (`filter`), `sendOrderConfirmation` of `confirmation-built-inline-from-order-fields` (`getCustomer`, `getShippingAddress`) and `registerCustomer` of `customer-created-inline-before-its-use` (`getParameter`).
- 2026-12-26: of the 25 eval documents, 18 are counted on stored model readings, 4 on generated lists and 3 on readings made from the expected abstractions.
- 2026-12-26: no case needs a fix, so no fix ticket is opened: the message of UP1 numbers each entry and gives its source line, and its answer names entries by number, so equal names stay apart there. No paid run follows from the count.
- Evidence, scratch files outside the repository: code, `node /var/tmp/p2/up1-classes-2/joined/stepZero.mjs`, result in `step-zero.json` beside it; eval documents, `node /var/tmp/p2/integrity/tmp/count-documents.mjs`, result in `count-documents.json` beside it.
