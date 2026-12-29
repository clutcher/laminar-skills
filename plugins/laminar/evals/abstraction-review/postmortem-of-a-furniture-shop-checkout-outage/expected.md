# postmortem-of-a-furniture-shop-checkout-outage

- Template: `postmortem`
- Document: `document.md`
- Held-out part: the section `Lessons`, lines 57-68 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/stock-cache`

- Check: Prediction Failure
- Name: `Stock cache`
- Section: `Contributing factors`
- Lines: 50, 51
- Claim: the name predicts a cache of the stock of each product, and line 50 states that it holds the price of each product, which checkout reads, and line 51 states that it kept the old prices.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The same naming requirement applies at every scale where boundaries exist, from variables to modules."

### E2. `design:/add-retry-to-payment-client`

- Check: Prediction Failure
- Name: `Add retry to payment client`
- Section: `Action items`
- Lines: 73
- Claim: the name predicts that the payment client tries a failed charge again, and the row states that the client also turns off the fraud check during the retries.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `design:/checkout-service`

- Check: Prediction Failure
- Name: `Checkout service`
- Section: `Contributing factors`
- Lines: 49
- Why simple: taking the cart, asking for the charge and creating the order are the parts of a checkout, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### F2. `document:/contributing-factors/why-the-cache-served-old-prices`

- Check: Prediction Failure
- Name: `Why the cache served old prices`
- Section: `Contributing factors`
- Lines: 53-55
- Why simple: the paragraph under the heading explains why each cached price never ran out, which is what the heading predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F4. `design:/stock-cache`

- Check: Incomplete Mental Model
- Name: `Stock cache`
- Section: `Contributing factors`
- Lines: 50, 51
- Why simple: line 50 says how long the cache holds a price, and line 55 says when that time starts again, which explains why no entry ran out. The report tells what the shop expected and what happened, so the 2 places do not contradict each other.
- Rule: it settles something else, or it holds for another case, also as an exception to the other, so both can hold together.
- Book: "the same business decision encoded in multiple locations, where changing one without the others creates a contradiction"

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
