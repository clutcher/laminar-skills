# prd-of-a-stationery-shop-loyalty-card

- Template: none of the architect. The document is a product requirements document, which the product manager of BMad Method writes.
- Document: `document.md`
- Held-out part: the section `Success metrics`, lines 180-189 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/rules-of-the-points/earning-points`

- Check: Incomplete Mental Model
- Name: `Earning points`
- Section: `Rules of the points`
- Lines: 83
- Claim: the rule gives 1 point for each full euro, so a purchase of 50 cents gives no point. The first test at line 173 buys an eraser for 50 cents and expects 1 new point, so the test and the rule contradict each other. The criterion at line 164 expects 12 points for 12.80 euros, which agrees with the rule.
- Rule: Then list in `differing` the numbers of those whose expected result cannot be right while Decision holds.
- Book: "A decision repeated in many places will drift over time"

### E2. `design:/welcome-letter`

- Check: Unnamed Part Failure
- Name: `Welcome letter`
- Section: `What we build`
- Lines: 70
- Claim: the greeting, the plastic card and the short guide are each a part of the letter that the customer reads or takes out. The window position and the postage are both for the envelope, which no name in the list says.
- Details: `design:/welcome-letter/window-position`, `design:/welcome-letter/postage`
- Missing part: the envelope
- Rule: Several lines become 1 part where they are pieces, ways or kinds of the same thing, and the reader must find the word for that thing.
- Book: "The name predicts the parts, but the details belong to a part it never names"

### E3. `design:/point-balance`

- Check: Incomplete Mental Model
- Name: `point balance`
- Section: `From the till to the card`
- Lines: 105
- Claim: the Till service raises the point balance and the Return desk lowers it. The text does not say how either of them makes the change and names no owner, so it leaves open which 1 abstraction owns the balance.
- Rule: Words that say only what happens to the data do not say how
- Book: "the mental model at each location feels finished and the reasoning feels sound"
- Result: to consider

## Must not appear

### F1. `document:/rules-of-the-points/end-of-points`

- Check: Incomplete Mental Model
- Name: `End of points`
- Section: `Rules of the points`
- Lines: 84
- Why simple: the criterion at line 165 expects that points from a purchase of 18 months ago are gone, which is the same end that the rule gives. A criterion only checks the rule, so it is no second place of the decision.
- Rule: Where there is none, give an empty list.
- Book: "one abstraction owns the decision, and every caller reaches it through that boundary"
- Result: to consider

### F2. `design:/loyalty-app/point-history`

- Check: Prediction Failure
- Name: `Point history`
- Section: `What we build`
- Lines: 69, 100, 154
- Why simple: the list says that it holds every change of the points with its day, its shop and its reason, which is what a history of the points predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
