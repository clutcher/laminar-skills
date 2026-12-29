# solution-design-of-a-cheese-shop-delivery: the held-out part

This file holds the expected and the forbidden lines of the held-out part that `expected.md` names. No tuning reads this file.

## Expected

### H-E1. `design:/forecast-check`

- Check: Prediction Failure
- Name: `Forecast check`
- Section: `Operational and security posture`
- Lines: 239
- Claim: the name predicts a check that compares forecasts and tells the result, and the line states that it also cancels every order of the day.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/warm-box-alert`

- Check: Prediction Failure
- Name: `Warm box alert`
- Section: `Operational and security posture`
- Lines: 238
- Why simple: the alert sends a message when a box is too warm, which is what the name predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### H-F2. `design:/address-log`

- Check: Prediction Failure
- Name: `Address log`
- Section: `Operational and security posture`
- Lines: 240
- Why simple: the log keeps who opened an address and when, which is what a log of the addresses predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
