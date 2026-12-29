# reference-of-a-chocolate-shop-backend

- Template: none. The document is the reference of the backend of a chocolate shop, and each section is 1 generic list.
- Document: `document.md`
- Held-out part: the sections `Vouchers` and `ticket_buyers`, lines 72-93 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.
- Checks: only Unnamed Part Failure has lines here, because each list tests whether its entries are direct parts of what its name says.

## Expected

### E1. `document:/operations-handbook`

- Check: Unnamed Part Failure
- Name: `Operations handbook`
- Section: `Operations handbook`
- Lines: 10-28
- Claim: the deployment, the configuration and the backup are each a part of the handbook, and the disk alert is 1 of the 14 alerts of the monitoring, which no heading names.
- Details: `document:/operations-handbook/disk-alert-at-90-percent`
- Missing part: the monitoring
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "that detail of the bathroom sits among parts of the apartment and breaks the principle"
- Maintainer: not confirmed yet

### E2. `document:/subscriptions-and-shop-holidays`

- Check: Unnamed Part Failure
- Name: `Subscriptions and shop holidays`
- Section: `Subscriptions and shop holidays`
- Lines: 39-48
- Claim: 2 operations belong to the subscriptions and 2 belong to the days on which the shop is closed. The 2 things have nothing in common, so the name only joins them with a word.
- Details: `design:/start-a-subscription`, `design:/cancel-a-subscription`, `design:/add-a-shop-holiday`, `design:/remove-a-shop-holiday`
- Details: `design:/start-a-subscription`, `design:/cancel-a-subscription`
- Details: `design:/add-a-shop-holiday`, `design:/remove-a-shop-holiday`
- Missing part: the subscriptions; the shop holidays
- Ruling: D521 (cc), a name that joins unrelated things does not pass.
- Book: "When an abstraction groups unrelated behavior, naming becomes impossible because the operations inside do not belong together."
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/backend`

- Check: Unnamed Part Failure
- Name: `backend/`
- Section: `backend/`
- Lines: 30-37
- Why simple: the catalog, the cart, the shipping and the payments are each 1 area of the shop, so each is a direct part of the backend.
- Ruling: D521 (t).
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F2. `design:/reservation`

- Check: Unnamed Part Failure
- Name: `Reservation`
- Section: `Workshop evenings`
- Lines: 55-60
- Why simple: to confirm, to move and to cancel are each an operation on the reservation, and the guest is the 1 method that tells which person the reservation is tied to.
- Ruling: D521 (cc), the operations on the thing that the name says, and D521 (b) for the guest.
- Book: "every public method should be part of what the class name describes"
- Maintainer: not confirmed yet

### F3. `document:/known-limits`

- Check: Unnamed Part Failure
- Name: `Known limits`
- Section: `Known limits`
- Lines: 63-70
- Why simple: the heading says a kind of text, and each entry is 1 limit that the team knows, whatever part of the shop it is about.
- Ruling: D521 (cc), a heading that says a kind of text describes each text of that kind, whatever its subject.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
