# Plan: pay for an order by card

A customer pays for an order by card once the order is placed. The shop sends the payment to the card provider and waits for its answer. Until the provider answers, the payment is pending. The provider answers in 1 of 2 ways: the payment is completed, with the transaction id of the provider, or it failed, with the error message of the provider. A completed payment never has an error message, and a failed payment never has a transaction id. A failed payment stays failed; the customer starts a new payment to try again.

## Changes

1. Add the payment of an order in a new package `com.example.shop.payment`: the id of the payment, the id of the order, the amount, and its state with the data of that state.
2. Add the card provider as an interface in the same package, with 1 method that sends a payment and returns the answer of the provider.
3. Add the operation that starts the payment of an order: it reads the order with `OrderRepository#getOrder`, takes `Order#calculateTotal` as the amount, stores the pending payment, sends it to the card provider, and stores the completed or the failed payment that the answer gives.
4. Add the operation that reads a payment by its id, which the order page shows: the state, and the transaction id or the error message where the state has one.
5. Tests: a payment that the provider completes, a payment that the provider refuses, and the read of each.
