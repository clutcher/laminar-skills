# Plan: pay a part of an order with a gift card

A customer may pay a part of an order with a gift card that the shop sold earlier. The customer types the code of the card, and a typed code may belong to no gift card that the shop sold. On the cart page the customer may check a code first, and the page then says only whether the code belongs to a gift card. At checkout the balance of the card is taken off the total of the order, up to the total, and the card keeps the rest.

## Changes

1. Add the operation that the cart page calls to check a code, in the package `com.example.shop.giftcard`. It answers whether the code belongs to a gift card that the shop sold.
2. Add the operation that checkout calls to pay with a gift card. It reads the order with `OrderRepository#getOrder` and the gift card by its code, takes the balance of the card off the total of the order up to the total, saves the card with the rest of its balance, and returns the amount the customer still pays. A code that belongs to no gift card is refused with `UnknownGiftCardException`.
3. Tests: a code that belongs to a gift card and a code that belongs to none, at the cart page; a card whose balance covers the whole order, a card whose balance covers a part of it, and a code that belongs to no gift card, at checkout.
