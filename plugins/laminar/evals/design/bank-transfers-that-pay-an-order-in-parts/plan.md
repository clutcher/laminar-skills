# Plan: pay an order in parts by bank transfer

A business customer may pay an order in parts by bank transfer, such as a deposit first and the rest on delivery. The bank tells the shop of each transfer it receives, with the id of the order, the amount and the time the money arrived. The shop keeps each of these transfers. The accounting staff read the transfers of an order, and the order counts as paid once the transfers sum to its total.

## Changes

1. Add the handler that the bank calls for each transfer it receives, in a new package `com.example.shop.payment`. It keeps the transfer with the id of the order, the amount and the time the money arrived. A transfer for an unknown order is refused with `UnknownOrderException`.
2. Add the operation that lists the transfers of an order for the accounting staff, oldest first.
3. Add the operation that answers whether an order is paid, which compares the sum of its transfers with `Order#calculateTotal`.
4. Tests: 1 transfer that pays the whole order, 2 transfers of which only the second makes the order paid, a transfer for an unknown order, and the list of the transfers of an order.
