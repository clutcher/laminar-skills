# reference-of-a-chocolate-shop-backend, held-out part

## Expected

### H-E1. `document:/vouchers`

- Check: Unnamed Part Failure
- Name: `Vouchers`
- Section: `Vouchers`
- Lines: 72-82
- Claim: to create, to get, to list and to cancel are each an operation on the vouchers, and to compare the check digit is a small piece of redeeming a voucher, which the list does not name.
- Details: `design:/compare-the-check-digit`
- Missing part: the redeeming of a voucher
- Ruling: D521 (cc), an entry that is only a small piece of a part does not pass.
- Book: "If the answer names something more specific, the operation belongs to that something rather than to the whole."
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `document:/ticket-buyers`

- Check: Unnamed Part Failure
- Name: `ticket_buyers`
- Section: `ticket_buyers`
- Lines: 84-93
- Why simple: the 2 names, the email and the phone number are each a direct fact of the buyer, which is what the table is named for.
- Ruling: D521 (r), whether an inner abstraction is a direct part is judged against the name as it stands.
- Book: "each field should be a part of what the class name describes, not a detail of a part"
- Maintainer: not confirmed yet
