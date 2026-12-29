# prd-of-a-stationery-shop-loyalty-card: the held-out part

This file holds the expected and the forbidden lines of the held-out part that `expected.md` names. No tuning reads this file.

## Expected

### H-E1. `design:/cards-in-use`

- Check: Prediction Failure
- Name: `Cards in use`
- Section: `Success metrics`
- Lines: 184
- Claim: the name predicts the number of cards that customers use, and the line states that it counts every card ever handed out, also the cards that nobody has shown again.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/vouchers-per-month`

- Check: Prediction Failure
- Name: `Vouchers per month`
- Section: `Success metrics`
- Lines: 185
- Why simple: the metric counts the vouchers that customers used in 1 month, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-F2. `design:/time-at-the-till`

- Check: Prediction Failure
- Name: `Time at the till`
- Section: `Success metrics`
- Lines: 186
- Why simple: the metric measures how long a purchase takes at the till, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
