# production-readiness-of-hardware-shop-click-and-collect

- Template: `production-readiness`
- Document: `document.md`
- Held-out part: the section `Recovery and security hygiene`, lines 57-66 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/store-locator`

- Check: Prediction Failure
- Name: `Store locator`
- Section: `Dependency and failure modes`
- Lines: 36, 38
- Claim: the name predicts a service that finds a store and gives its address and hours, and the list item at line 38 states that the service also calls it to send the pickup SMS to the customer. Line 36 is the place of the service in the table of the dependencies.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `validateDelivery()`, you predict it checks delivery fields and nothing else."

### E2. `design:/high-checkout-latency`

- Check: Prediction Failure
- Name: `High checkout latency`
- Section: `Observability and alerting`
- Lines: 53
- Claim: the name predicts an alert on slow answers, and the line states that the alert pages on the error rate of the collection bookings and measures no time.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `design:/book-collection-slot`

- Check: Prediction Failure
- Name: `Book collection slot`
- Section: `Service and criticality`
- Lines: 27
- Why simple: the check of the stock of the store, the reservation of the items and the booked pickup time all work together to book a collection slot, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "The name `reserveInventory` covers finding stock, checking availability, and reserving quantities, because all operations work together to reserve inventory for an order."

### F2. `design:/slots-per-store-dashboard`

- Check: Prediction Failure
- Name: `Slots per store dashboard`
- Section: `Observability and alerting`
- Lines: 54
- Why simple: the dashboard shows the free pickup slots of each store, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
