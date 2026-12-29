# arch-epic-of-tea-shop-gift-cards

- Template: `arch-epic`
- Document: `document.md`
- Held-out part: the section `Component and state flows`, lines 60-77 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/count-active-gift-cards`

- Check: Prediction Failure
- Name: `Count active gift cards`
- Section: `Story seam contracts`
- Lines: 40
- Claim: the name predicts a number of active cards, and the line states that the operation returns a page of the active cards, each with its code, its balance and its expiry date.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `getUserCount()`, you predict it returns a number, but if it returns a `UserSearchResult` object, your prediction fails because the name misled you about the return type."

### E2. `design:/gift-card-balances`

- Check: Prediction Failure
- Name: `gift_card_balances`
- Section: `Data schema and migrations`
- Lines: 48
- Claim: the name predicts a table that holds the balance of each card, and the line states that the table holds the buyer, the recipient, the message and the design, and that the balance is computed from another table.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The same naming requirement applies at every scale where boundaries exist, from variables to modules."

### E3. `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/redeemable-cards`, `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/card-validity-rule`

- Check: Incomplete Mental Model
- Name: `Redeemable cards`, `Card validity rule`
- Section: `AD-5 — A redemption never takes more than the balance`, `AD-6 — A gift card pays for 12 months`
- Lines: 85, 92
- Claim: both rules answer how long a gift card pays, and both say 12 months after the purchase. The text says that Redeem gift card checks it on its own and that the checkout module works it out on its own, so a change of 1 of them leaves the other as it is.
- Rule: `isNamed` is yes only where the words say that a service, a job, a team or another abstraction does the work itself, such as decides, works out, calculates or checks.
- Book: "A decision repeated in many places will drift over time"

### E5. `design:/gift-card-redemptions/refunded-amount`

- Check: Prediction Failure
- Name: `refunded_amount`
- Section: `Data schema and migrations`
- Lines: 57
- Claim: the name predicts the sum of money that the shop refunded, and the line of the column in the fenced block states that it holds how many times the shop refunded the order.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "Variable names encapsulate values: `totalPrice` tells you what the number represents without examining how it was calculated."

### E11. `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/cards-in-1-order`, `document:/invariants-and-decisions/ad-7-the-payment-step-stays-short/cards-on-the-payment-page`

- Check: Incomplete Mental Model
- Name: `Cards in 1 order`, `Cards on the payment page`
- Section: `AD-5 — A redemption never takes more than the balance`, `AD-7 — The payment step stays short`
- Lines: 86, 99
- Claim: both rules answer how many gift cards can pay 1 order: `Cards in 1 order` says at most 2, and `Cards on the payment page` says at most 5, so the text contradicts itself, and a reader who follows 1 of them does not see that the other says something else.
- Rule: it settles the same, the 2 cases can meet, and it gives another answer there, so both can never hold together.
- Book: "A decision repeated in many places will drift over time"

## Must not appear

### F1. `design:/redeem-gift-card`

- Check: Prediction Failure
- Name: `Redeem gift card`
- Section: `Story seam contracts`
- Lines: 39
- Why simple: the check of the code, the check of the balance, the lower balance and the record of the redemption all work together to redeem the card, so the name describes the whole.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."

### F2. `design:/current-gift-card-designs`

- Check: Prediction Failure
- Name: `Current gift card designs`
- Section: `Story seam contracts`
- Lines: 41
- Why simple: the operation takes no input and exposes a value, the designs on sale, so a value name predicts it.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "A value name fits only the opposite case, where the method exposes a value without taking input."

### F3. `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/design-sale-period`

- Check: Incomplete Mental Model
- Name: `Design sale period`
- Section: `AD-6 — A gift card pays for 12 months`
- Lines: 93
- Why simple: the rule decides how long the shop sells a card design, and the validity rules decide how long a bought card pays; the 2 decisions share the period of 12 months and serve different business purposes, so they are 2 decisions.
- Rule: it settles something else, or it holds for another case, also as an exception to the other, so both can hold together.
- Book: "unrelated business rules must not share one abstraction even when their code looks identical"
- Result: to consider

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
