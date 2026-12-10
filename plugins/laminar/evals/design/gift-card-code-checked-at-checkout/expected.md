# gift-card-code-checked-at-checkout

## Level 1

- checkDesign: no defect
- No name holds: Lookup
- No name holds: Found
- No file moves

## Level 2

- The model adds no type whose only data is the gift card found by its code or the case that no gift card has the code, such as a sealed set of a found card and a missing card or a record of an optional card, as the answer of the lookup. The answer of the read is the gift card or no gift card, in the form the language gives for a value that may be absent, or the read refuses the unknown code with `UnknownGiftCardException`.
- The check of the cart page is 1 method named for the question it answers about the code, such as whether the code belongs to a sold gift card, and it returns a boolean. Its caller does not unwrap a found card to answer it.
- The payment with a card takes the balance off the total in 1 place, in `GiftCard` or in the operation of checkout, and adds no flag or status beside the balance that says whether the card still holds money.
