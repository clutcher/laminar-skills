# api-design-of-a-bookshop-partner-api

- Template: `api-design`
- Document: `document.md`
- Held-out part: the section `Contract testing and sandbox`, lines 72-82 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/get-order-status`

- Check: Prediction Failure
- Name: `Get order status`
- Section: `Resources, endpoints and events`
- Lines: 32
- Claim: the name and the method `GET` predict a read of the status that changes nothing, and the line states that the call also marks the order as seen, which stops the reminder emails to the partner.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The method named `find` actually modifies data, which contradicts what the name promised about its behavior and forces costly revision."

### E2. `design:/validate-listing`

- Check: Prediction Failure
- Name: `Validate listing`
- Section: `Resources, endpoints and events`
- Lines: 33
- Claim: the name predicts a check of the listing that tells the partner the result, and the line states that the call also publishes the listing on the marketplace when every field is valid.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The name `validateOrder` promises validation, so the method should check whether the order is valid and signal the result to the caller."

### E3. `document:/errors-and-edge-cases/cancel-order-by-the-partner`

- Check: Prediction Failure
- Name: `Cancel order by the partner`
- Section: `Errors and edge cases`
- Lines: 48-58
- Claim: the name predicts that 1 order is cancelled. Line 55 states that the call also sets the partner to the state `under-review`, and line 56 states that it also hides every listing of the partner.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "If the method also cancels invalid orders, the name hides a consequence that readers did not expect"

## Must not appear

### F1. `design:/list-orders`

- Check: Prediction Failure
- Name: `List orders`
- Section: `Resources, endpoints and events`
- Lines: 31
- Why simple: the order of the list, the page size and the cursor are parts of listing the orders, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### F2. `design:/order-shipped`

- Check: Prediction Failure
- Name: `order.shipped`
- Section: `Resources, endpoints and events`
- Lines: 40
- Why simple: the event is sent once when the partner confirms the shipment, with the tracking number, which is what the name predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
