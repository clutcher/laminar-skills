# arch-epic-of-tea-shop-gift-cards: the held-out part

No tuning reads this file. The held-out part is the section `Component and state flows`, lines 60-77 of `document.md`.

## Expected

### H-E1. `design:/expire-gift-cards`

- Check: Prediction Failure
- Name: `Expire gift cards`
- Section: `Component and state flows`
- Lines: 76
- Claim: the name predicts that the job ends the cards past their expiry date, and the line states that the job also deletes every card whose buyer has closed the customer account, whatever its expiry date.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `validateDelivery()`, you predict it checks delivery fields and nothing else."

## Must not appear

### H-F1. `design:/send-gift-card-email`

- Check: Prediction Failure
- Name: `Send gift card email`
- Section: `Component and state flows`
- Lines: 75
- Why simple: the render of the email from the design and the message and the send to the recipient with the code are the parts of sending the email of a card.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "In both cases, the behavior behind the boundary belongs together, which means a short accurate name describes the whole without leaving anything out."
