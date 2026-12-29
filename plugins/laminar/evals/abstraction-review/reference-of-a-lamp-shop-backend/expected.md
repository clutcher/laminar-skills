# reference-of-a-lamp-shop-backend

- Template: none. The document is the reference of the backend of a lamp shop, and each section is 1 generic list.
- Document: `document.md`
- Held-out part: the sections `Vouchers` and `evening_tickets`, lines 78-99 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.
- Checks: only Unnamed Part Failure has lines here, because each list tests whether its entries are direct parts of what its name says.
- Borderline: `LampRepair` holds 1 fact alone of another thing, so by D521 (bb) it stands in no line, neither expected nor forbidden.

## Expected

### E1. `document:/backend`

- Check: Unnamed Part Failure
- Name: `backend/`
- Section: `backend/`
- Lines: 30-37
- Claim: the catalog, the cart and the payments are each 1 area of the shop, and the check of a card number is a small piece of the payments, so it is a detail of the folder that stands beside it.
- Details: `design:/backend-card-number-check-ts`
- Missing part: the payments
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "If the answer names something more specific, the operation belongs to that something rather than to the whole."
- Maintainer: not confirmed yet

### E2. `design:/reservation`

- Check: Unnamed Part Failure
- Name: `Reservation`
- Section: `Workshop evenings`
- Lines: 55-61
- Claim: to confirm, to move and to cancel are each an operation on the reservation, and the email and the phone number are 2 facts of the guest, so they are details of a person whom the class does not name as 1 thing.
- Details: `design:/reservation/guestemail`, `design:/reservation/guestphone`
- Missing part: the guest
- Ruling: D521 (bb) for the second fact of another thing, and D521 (z) for a method that only returns a value.
- Book: "so a reader looking for its address finds four separate fields and no name to hold them under"
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/operations-handbook`

- Check: Unnamed Part Failure
- Name: `Operations handbook`
- Section: `Operations handbook`
- Lines: 10-28
- Why simple: the deployment, the configuration, the backup and the monitoring are each a part of running the backend, and the monitoring is the whole of its part.
- Ruling: D521 (cc), an entry that is alone and the whole of its part passes.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F2. `document:/subscriptions-and-renewals`

- Check: Unnamed Part Failure
- Name: `Subscriptions and renewals`
- Section: `Subscriptions and renewals`
- Lines: 39-48
- Why simple: to start, to cancel, to renew and to turn off the renewal are each an operation on a subscription, and a renewal belongs to a subscription, so the 2 words of the name belong together.
- Ruling: D521 (cc), a name that joins 2 things that belong together passes.
- Book: "When an abstraction groups related behavior, naming comes naturally, because all the operations inside belong together."
- Maintainer: not confirmed yet

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
