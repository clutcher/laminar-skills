# security-review-of-cosmetics-shop-accounts

- Template: `security-review`
- Document: `document.md`
- Held-out part: the section `Remediation plan`, lines 61-67 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/read-only-support-role`

- Check: Prediction Failure
- Name: `Read-only support role`
- Section: `Architecture and data flows`
- Lines: 28
- Claim: the name predicts a role that only reads, and the line states that the role also changes the delivery address of an order and issues refunds.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The method named `find` actually modifies data, which contradicts what the name promised about its behavior and forces costly revision."

### E2. `design:/password-reset-check`

- Check: Prediction Failure
- Name: `Password reset check`
- Section: `Key request flows`
- Lines: 42
- Claim: the name predicts a check of the reset token that gives its result, and the line states that the step also signs the customer in with a new session.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The name `validateOrder` promises validation, so the method should check whether the order is valid and signal the result to the caller."

### E3. `document:/architecture-and-data-flows`

- Check: Unnamed Part Failure
- Name: `Architecture and data flows`
- Section: `Security review: customer accounts of the cosmetics shop`
- Lines: 22-37
- Claim: the heading describes the components of the accounts and their data flows, and `Reset email button colour` is a detail of the reset email, a part the section never names.
- Details: `design:/reset-email-button-colour`
- Missing part: the reset email
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "The name predicts the parts, but the details belong to a part it never names"

## Must not appear

### F1. `design:/login-rate-limiter`

- Check: Prediction Failure
- Name: `Login rate limiter`
- Section: `Architecture and data flows`
- Lines: 27
- Why simple: counting the failed sign-ins and blocking the sign-in after 5 failures are the parts of limiting the rate of sign-ins, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### F2. `design:/customer-database`

- Check: Prediction Failure
- Name: `Customer database`
- Section: `Architecture and data flows`
- Lines: 29
- Why simple: the database holds the accounts, the addresses and the order history of the customers, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "Class names encapsulate what the class represents: `Customer` models a customer, `PriceCalculator` calculates prices, and `PlaceOrderRequest` carries the data needed to place an order."

### F3. `document:/findings`

- Check: Unnamed Part Failure
- Name: `Findings`
- Section: `Security review: customer accounts of the cosmetics shop`
- Lines: 45
- Why simple: `Authentication` and `Authorization` each hold the findings of 1 area of the review, so each of them is for the findings themselves.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
