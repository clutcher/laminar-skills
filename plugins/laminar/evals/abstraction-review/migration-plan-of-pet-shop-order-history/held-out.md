# migration-plan-of-pet-shop-order-history: the held-out part

No tuning reads this file. The held-out part is the section `Communication and decommission`, lines 64-89 of `document.md`.

## Expected

### H-E1. `design:/customer-notice`

- Check: Prediction Failure
- Name: `Customer notice`
- Section: `Communication and decommission`
- Lines: 66
- Claim: the name predicts a message that tells the customers about the migration, and the line states that the email also resets the password of each customer.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/drop-old-tables`

- Check: Prediction Failure
- Name: `Drop old tables`
- Section: `Communication and decommission`
- Lines: 67
- Why simple: the order team drops the 3 old order tables after the soak time, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-F2. `design:/notice-status-table`

- Check: Incomplete Mental Model
- Name: `Notice status table`
- Section: `Communication and decommission`
- Lines: 71
- Why simple: the Notice send job writes only the send time, and the Returned email job writes only the return reason, so each job writes its own data and no data of the table has a second writer.
- Rule: Then give in `shared` each piece of data that 2 or more writers write, with their numbers.
- Book: "Does the decision I am changing live in any other place?"
- Result: to consider
