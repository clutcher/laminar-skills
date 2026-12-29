# tech-evaluation-of-kitchenware-shop-search

- Template: `tech-evaluation`
- Document: `document.md`
- Held-out part: the section `Spike and verification`, lines 55-78 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/candidate-a-keep-the-current-search`

- Check: Prediction Failure
- Name: `Candidate A — Keep the current search`
- Section: `Candidates`
- Lines: 38
- Claim: the name predicts that the shop keeps the search it has, and the line states that the shop replaces it with a new index that the shop team builds.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "From this observation emerges a direct link between naming and cognitive load: names do not just describe but create expectations about behavior."

### E2. `design:/query-latency`

- Check: Prediction Failure
- Name: `Query latency`
- Section: `Decision scope and disqualifiers`
- Lines: 30
- Claim: the name predicts a score of the time a query takes, and the line scores the monthly price of the option.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `design:/typo-tolerance`

- Check: Prediction Failure
- Name: `Typo tolerance`
- Section: `Decision scope and disqualifiers`
- Lines: 29
- Why simple: the line scores whether a query with a wrong letter still finds the product, which is what the name predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F2. `design:/candidate-c-build-in-house`

- Check: Prediction Failure
- Name: `Candidate C — Build in-house`
- Section: `Candidates`
- Lines: 40
- Why simple: the shop team builds and runs its own search server, which is what building in-house predicts.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
