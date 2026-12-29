# solution-design-of-a-toy-shop-returns

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the section `Operational and security posture`, lines 118-130 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/when-something-fails`

- Check: Fail Fast
- Name: `The payment provider refuses a refund`
- Section: `When something fails`
- Lines: 114
- Claim: the refund was refused, so no money moves. The return is set to `paid back` and the customer reads that the money is on its way, so both hold something that did not happen, and only a log knows it.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

### E2. `design:/shelf-list-job`

- Check: Looped I/O
- Name: `GET /toys/{toyId}/count`
- Section: `The shelf list`
- Lines: 94-96
- Claim: the job sends 1 request to another service for each toy, which is about 40 requests. The Stock service already answers 1 request for up to 500 toys with the same counts, as the sentence below the diagram says.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

### E3. `document:/proposed-solution/decisions/d-2`

- Check: Leaked Details
- Name: `D-2`
- Section: `Decisions`
- Lines: 59
- Claim: how much an opened box costs is a rule of the business. The page works it out, and the page only shows a return and takes the input. The Returns service, which holds the rules of a return, only stores the fee.
- Book: "So a business rule has one home and cannot appear again in the controllers or repositories"
- Maintainer: not confirmed yet

## Must not appear

### F1. `document:/when-something-fails`

- Check: Fail Fast
- Name: `The carrier gives no label after 3 tries`
- Section: `When something fails`
- Lines: 113
- Why simple: the customer learns that there is no label and what to do next, so the failure is told as a failure.
- Book: "a guard that rejects truly invalid input should signal that failure instead of returning in silence"
- Maintainer: not confirmed yet

### F2. `document:/when-something-fails`

- Check: Fail Fast
- Name: `The Stock service does not answer`
- Section: `When something fails`
- Lines: 115
- Why simple: the list goes out, but its first line says that the counts are missing. The list leaves out only what was lost, and it claims nothing false.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

### F3. `document:/when-something-fails`

- Check: Fail Fast
- Name: `The customer has no order within 30 days from the delivery`
- Section: `When something fails`
- Lines: 116
- Why simple: nothing went wrong. The page asks which toys the customer can send back, and the empty list is the true answer.
- Book: "the practitioner defined the operation so that the edge case became normal behavior"
- Maintainer: not confirmed yet

### F4. `design:/returns-service`

- Check: Looped I/O
- Name: `ask for the label of the return`
- Section: `The label`
- Lines: 76-77
- Why simple: the loop repeats 1 request for 1 return until an answer comes. It does not go over items, so there is nothing to put into 1 request.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

### F5. `document:/proposed-solution/decisions/d-1`

- Check: Leaked Details
- Name: `D-1`
- Section: `Decisions`
- Lines: 58
- Why simple: the Returns service decides the rule of the 30 days. The page only uses the answer to offer the button.
- Book: "So a business rule has one home and cannot appear again in the controllers or repositories"
- Maintainer: not confirmed yet

### F6. `document:/proposed-solution/decisions/d-3`

- Check: Leaked Details
- Name: `D-3`
- Section: `Decisions`
- Lines: 60
- Why simple: the page checks only the form of the input, which is 8 digits. It decides nothing about the return.
- Book: "only translate, never decide"
- Maintainer: not confirmed yet

### F7. `document:/proposed-solution/decisions/d-4`

- Check: Leaked Details
- Name: `D-4`
- Section: `Decisions`
- Lines: 61
- Why simple: a person decides whether the toy can be sold again, and the page shows the answer. No part of the software decides the rule.
- Book: "So a business rule has one home and cannot appear again in the controllers or repositories"
- Maintainer: not confirmed yet

### F8. `document:/proposed-solution/decisions/d-5`

- Check: Leaked Details
- Name: `D-5`
- Section: `Decisions`
- Lines: 62
- Why simple: the order and the colour of a list are how the page shows the returns, which is the work of a page and no rule of the business.
- Book: "only translate, never decide"
- Maintainer: not confirmed yet

### F9. `design:/refund-job`

- Check: Looped I/O
- Name: `tells the payment provider to pay the money back`
- Section: `The money`
- Lines: 105
- Why simple: the job sends 1 request for each refund, and the payment provider takes only 1 refund in a request. The document says so, so there is no single request that could take all refunds.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

### F10. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of a result on an Unnamed Part Failure gives, is the 1 exception.
