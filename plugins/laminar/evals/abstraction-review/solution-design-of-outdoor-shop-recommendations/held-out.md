# solution-design-of-outdoor-shop-recommendations: the held-out part

No tuning reads this file. The held-out part is the section `Rollout and risks`, lines 65-75 of `document.md`.

## Expected

### H-E1. `design:/recommendations-off-switch`

- Check: Prediction Failure
- Name: `Recommendations off switch`
- Section: `Rollout and risks`
- Lines: 68
- Claim: the name predicts a switch that turns the recommendations off and back on, and the line states that it also deletes the index, so the training job must build it again.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/shadow-mode`

- Check: Prediction Failure
- Name: `Shadow mode`
- Section: `Rollout and risks`
- Lines: 67
- Why simple: the service computes and logs the recommendations while the page shows none, which is what a shadow mode is in the field of rollouts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
