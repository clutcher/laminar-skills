# api-design-of-a-bookshop-partner-api: the held-out part

No tuning reads this file. The held-out part is the section `Contract testing and sandbox`, lines 72-82 of `document.md`.

## Expected

### H-E1. `design:/reset-sandbox`

- Check: Prediction Failure
- Name: `Reset sandbox`
- Section: `Contract testing and sandbox`
- Lines: 79
- Claim: the name predicts a call that clears the sandbox data of the partner, and the line states that it also replaces the live API key of the partner, which is outside the sandbox.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/create-test-order`

- Check: Prediction Failure
- Name: `Create test order`
- Section: `Contract testing and sandbox`
- Lines: 78
- Why simple: the call creates an order in the sandbox that no customer pays and no partner ships, which is what a test order is.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
