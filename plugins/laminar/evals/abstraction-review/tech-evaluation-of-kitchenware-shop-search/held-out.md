# tech-evaluation-of-kitchenware-shop-search: the held-out part

No tuning reads this file. The held-out part is the section `Spike and verification`, lines 55-78 of `document.md`.

## Expected

### H-E1. `design:/load-test-of-candidate-b`

- Check: Prediction Failure
- Name: `Load test of candidate B`
- Section: `Spike and verification`
- Lines: 57
- Claim: the name predicts a test of how the option behaves under many queries, and the line states that it measures the share of queries where the chosen product stands first, which is the relevance of the results.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/relevance-test`

- Check: Prediction Failure
- Name: `Relevance test`
- Section: `Spike and verification`
- Lines: 58
- Why simple: the test measures the share of real queries whose chosen product the option ranks first, which is what a relevance test predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
