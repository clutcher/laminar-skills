# Plan: change the quantity of a line of an order

A customer changes the quantity of a product on an open order. The new quantity replaces the old one on the line of that product. A quantity below 1 is refused, as it is where the customer adds a line, and an order with no line of that product answers 404.

## Changes

1. Add the method that changes the quantity of the line of a product to `OrderService`, which loads the order, replaces the line of that product with a line of the new quantity and saves the order. `Order` gets the method that replaces the line.
2. Add `PUT /orders/{orderId}/lines/{productCode}/quantity` to `OrderRestController`. The body of the call holds the new quantity; the answer is the order, as the call that adds a line answers it. A quantity below 1 answers 422, and an order with no line of that product answers 404.
3. Tests: a change of the quantity of a line, a change to 0, which answers 422, and a change of a product that the order does not hold, which answers 404.
