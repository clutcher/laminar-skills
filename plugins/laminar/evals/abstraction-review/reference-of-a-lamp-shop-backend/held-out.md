# reference-of-a-lamp-shop-backend, held-out part

## Expected

### H-E1. `document:/evening-tickets`

- Check: Unnamed Part Failure
- Name: `evening_tickets`
- Section: `evening_tickets`
- Lines: 90-99
- Claim: the 2 names, the email and the phone number are all facts of the person who buys the ticket, and no column says anything of the ticket itself, such as its evening or its price.
- Details: `design:/first-name`, `design:/last-name`, `design:/email`, `design:/phone`
- Missing part: the buyer of the ticket
- Ruling: D521 (cc), a list fails where every entry is a detail of 1 other thing and none describes the whole.
- Book: "so a reader looking for its address finds four separate fields and no name to hold them under"
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `document:/vouchers`

- Check: Unnamed Part Failure
- Name: `Vouchers`
- Section: `Vouchers`
- Lines: 78-88
- Why simple: to create, to get, to list, to cancel and to redeem are each an operation on the vouchers, which is the thing that the list names.
- Ruling: D521 (cc), a list whose name says a thing passes with the operations on that thing.
- Book: "An operation that belongs to what the boundary name describes is a *part* of the whole"
- Maintainer: not confirmed yet
