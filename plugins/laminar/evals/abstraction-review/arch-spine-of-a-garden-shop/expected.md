# arch-spine-of-a-garden-shop

- Template: `arch-spine`
- Document: `document.md`
- Held-out part: the section `Contract index`, lines 103-112 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/get-delivery-slots`

- Check: Prediction Failure
- Name: `Get delivery slots`
- Section: `Delivery Service`
- Lines: 57
- Claim: the name predicts a read that returns the free slots and changes nothing, and the line states that the operation also holds the first free slot for the customer for 30 minutes, so no other customer can book it.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The method named `find` actually modifies data, which contradicts what the name promised about its behavior and forces costly revision."

### E2. `design:/order-shipped`

- Check: Prediction Failure
- Name: `Order shipped`
- Section: `Events`
- Lines: 68
- Claim: the name predicts an event that is sent when the order leaves the shop, and the line states that the event is sent when the payment is captured, before the warehouse starts to pack the order.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### E3. `document:/design-paradigm-and-boundaries`

- Check: Unnamed Part Failure
- Name: `Design paradigm and boundaries`
- Section: `Architecture spine: the online garden shop`
- Lines: 32-48
- Claim: the services and the events are each a part of the design. The nightly job belongs to the Stock Service, as line 62 states, and the Stock Service stands in the same section, so 1 detail stands beside its own part.
- Details: `document:/design-paradigm-and-boundaries/nightly-stock-count-job`
- Missing part: the Stock Service, which stands in the same section
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "If a toilet bowl appears next to the rooms, that detail of the bathroom sits among parts of the apartment and breaks the principle."

## Must not appear

### F1. `design:/place-order`

- Check: Prediction Failure
- Name: `Place order`
- Section: `Order Service`
- Lines: 52
- Why simple: the check of the cart lines, the reservation of the stock, the payment and the creation of the order are all parts of placing an order, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "The name `reserveInventory` covers finding stock, checking availability, and reserving quantities, because all operations work together to reserve inventory for an order."

### F2. `design:/run`

- Check: Prediction Failure
- Name: `Run`
- Section: `Nightly stock count job`
- Lines: 64
- Why simple: the general name `Run` stands under the specific name `Nightly stock count job`, and the 2 names together predict that the operation counts the stock, which is what the line states.
- Rule: "The outer name gives context to the inner one", so read both names together.
- Book: "The rule is not that general method names are bad, but that the class and method together must give readers enough to predict the result."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
