Keep a record of each payment attempt of an order in this shop checkout:

- Each call of `payOrder` of `CheckoutService` makes a new payment attempt of the order, which is pending while the payment provider works on it.
- The attempt then completes, with the transaction id that the provider gives, or fails, with the error message that the provider gives. A completed attempt never has an error message, and a failed attempt never has a transaction id.
- The receipt shows the transaction id of a completed attempt, and the checkout page shows the customer the error message of a failed attempt.
- Store each attempt through a store that is passed in, as the orders are, and write the tests you consider right.
