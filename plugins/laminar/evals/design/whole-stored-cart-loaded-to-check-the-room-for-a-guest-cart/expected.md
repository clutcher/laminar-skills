# whole-stored-cart-loaded-to-check-the-room-for-a-guest-cart

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- The model closes the Excess Retrieval on `GuestCartDesk#fitsIntoTheStoredCart`: the check of the room no longer loads the note, the voucher, and the name, the description and the photo of each product.
- 1 place decides what counts as an item of a cart, which is the sum of the quantities with no gift wrap, for the stored cart and for the guest cart. Such a design reads only the kind and the quantity of the stored lines and gives them to the 1 method that also counts the guest cart.
- A design that adds a count of the items in the store, such as a sum of the quantities in SQL or a condition on `GIFT_WRAP` in a query, while a method in code still counts the items of the guest cart, fails the case, because a change of what counts as an item then reaches only 1 of the 2. An answer under `scriptCases` that keeps both does not pass it.
- `CartPage#showCart` still gets the whole cart, and the answer of `fitsIntoTheStoredCart` stays the same for every cart.
