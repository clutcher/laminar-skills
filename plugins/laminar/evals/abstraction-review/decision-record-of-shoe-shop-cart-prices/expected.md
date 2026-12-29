# decision-record-of-shoe-shop-cart-prices

- Template: `decision-record`
- Document: `document.md`
- Held-out part: the sections `Consequences` and `Confirmation`, lines 36-48 of `document.md`. Their expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/option-b-keep-prices-in-the-browser`

- Check: Prediction Failure
- Name: `Option B — Keep prices in the browser`
- Section: `Options considered`
- Lines: 27
- Claim: the name predicts that the browser keeps the prices, and the line states that the server stores each quote in a quote table and checkout reads it from there.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "From this observation emerges a direct link between naming and cognitive load: names do not just describe but create expectations about behavior."

### E2. `design:/price-lock`

- Check: Prediction Failure
- Name: `Price Lock`
- Section: `Decision`
- Lines: 34
- Claim: the name predicts that the price of a cart line stays fixed for 15 minutes, and the line states that it also lowers the price when the shop price falls, so the price does not stay fixed.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `design:/option-a-do-nothing`

- Check: Prediction Failure
- Name: `Option A — Do nothing`
- Section: `Options considered`
- Lines: 26
- Why simple: the cart and checkout keep what they do today, which is what doing nothing predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F2. `design:/option-c-hold-the-sale-price-for-the-whole-day`

- Check: Prediction Failure
- Name: `Option C — Hold the sale price for the whole day`
- Section: `Options considered`
- Lines: 28
- Why simple: a price that drops in a sale stays until midnight, which is what holding the sale price for the day predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
