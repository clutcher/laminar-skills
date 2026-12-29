# postmortem-of-a-furniture-shop-checkout-outage: the held-out part

No tuning reads this file. The held-out part is the section `Lessons`, lines 57-68 of `document.md`.

## Expected

### H-E1. `document:/lessons/what-went-well`

- Check: Prediction Failure
- Name: `What went well`
- Section: `Lessons`
- Lines: 59-63
- Claim: the heading predicts a list of what went well, and each of its 3 items states what went poorly: no alert fired, the engineer did not know the cache, and the refund script was written during the incident.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "From this observation emerges a direct link between naming and cognitive load: names do not just describe but create expectations about behavior."

## Must not appear

### H-F1. `document:/lessons/where-we-got-lucky`

- Check: Prediction Failure
- Name: `Where we got lucky`
- Section: `Lessons`
- Lines: 65-67
- Why simple: the paragraph states that the error started when few customers order, which is luck, so the heading predicts what the section holds.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
