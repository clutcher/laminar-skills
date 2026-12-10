# Plan: record when an order was paid

A customer places an order first and pays for it later, by card. The card provider confirms each payment with the id of the order and the time the order was paid. The shop now records that time on the order. An unpaid order has no time of payment yet. The order list of a customer shows the time of payment beside the time the order was placed, and shows it empty for an order that is not paid yet.

## Changes

1. Add the handler that the card provider calls when it confirms a payment, in a new package `com.example.shop.payment`. It reads the order with `OrderRepository#getOrder`, records the time of payment on it and saves it. A second confirmation of an order that is already paid is refused with `OrderAlreadyPaidException`.
2. Add the time of payment to each entry that `OrderListService#listOrdersOfCustomer` returns.
3. Tests: a confirmation that records the time of payment, a second confirmation that is refused, and an order list with 1 paid and 1 unpaid order.
