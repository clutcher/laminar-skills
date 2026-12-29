# decision-record-of-shoe-shop-cart-prices: the held-out part

No tuning reads this file. The held-out part is the sections `Consequences` and `Confirmation`, lines 36-48 of `document.md`.

## Expected

### H-E1. `design:/quote-cleanup`

- Check: Prediction Failure
- Name: `Quote cleanup`
- Section: `Consequences`
- Lines: 40
- Claim: the name predicts a job that removes the expired quotes, and the line states that it also sends an email to each customer whose quote expired with a cart that was not paid.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `validateDelivery()`, you predict it checks delivery fields and nothing else."

### H-E2. `document:/consequences`

- Check: Unnamed Part Failure
- Name: `Consequences`
- Section: `Decision record: hold cart prices for 15 minutes`
- Lines: 36-42
- Claim: the heading describes the consequences of the decision, and `Email subject line` is a detail of the email about an expired quote, a part the section never names.
- Details: `design:/email-subject-line`
- Missing part: the email about an expired quote
- Rule: every number that belongs to Name only through that thing. 1 number is enough.
- Book: "The name predicts the parts, but the details belong to a part it never names"

## Must not appear

### H-F1. `design:/quote-table`

- Check: Prediction Failure
- Name: `Quote table`
- Section: `Consequences`
- Lines: 41
- Why simple: the table holds 1 quote per cart line with its price and its time, which is what the name predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "The same naming requirement applies at every scale where boundaries exist, from variables to modules."

### H-F2. `design:/checkout-price-complaints`

- Check: Prediction Failure
- Name: `Checkout price complaints`
- Section: `Confirmation`
- Lines: 46
- Why simple: the measure counts the support tickets that name a price change at checkout, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-F3. `document:/confirmation`

- Check: Unnamed Part Failure
- Name: `Confirmation`
- Section: `Decision record: hold cart prices for 15 minutes`
- Lines: 44-47
- Why simple: each of the 2 measures states when the decision holds, so both fit that choice in the same way.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "extraction should stop once every operation is already a part of what the name describes"
