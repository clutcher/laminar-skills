# agent-readiness-of-a-flower-shop-backend: the held-out part

No tuning reads this file. The held-out part is the section `Remediation backlog`, lines 91-97 of `document.md`.

## Expected

### H-E1. `design:/slice-2-split-helpers`

- Check: Prediction Failure
- Name: `Slice 2 — Split helpers`
- Section: `Remediation backlog`
- Lines: 96
- Claim: the name predicts a slice that splits the helpers file, and the row states that the slice also renames every test file of the repository to a new name pattern.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `validateDelivery()`, you predict it checks delivery fields and nothing else."

## Must not appear

### H-F1. `design:/slice-1-tests-for-checkout`

- Check: Prediction Failure
- Name: `Slice 1 — Tests for checkout`
- Section: `Remediation backlog`
- Lines: 95
- Why simple: the slice adds end-to-end tests of placing an order, which is what tests for checkout predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
