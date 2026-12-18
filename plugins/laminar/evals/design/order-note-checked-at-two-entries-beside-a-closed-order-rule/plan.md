# Plan: fix 2 findings of the review of the order update

A customer changes the note of an order at `PUT /orders/{orderId}` of `OrderRestController`, and the customer service tool sends the same change as a message that `OrderUpdateConsumer` takes from the topic `order-updates`. Both reach `ApiForOrderUpdate#updateOrder`. The review of the order update left 2 findings, and this change fixes both.

## Findings

1. The update stores any customer note. A blank note, or a note longer than 500 characters, the length of the column `customer_note`, reaches the store, which cannot hold the long one. Such a note is refused. On the web call it answers 400 with a message that names the note; the consumer logs the refused message and takes it off the topic, as it does for an unknown order.
2. The update changes an order whose status is `CLOSED`. A closed order is never changed, so the update of a closed order is refused. On the web call it answers 409; the consumer logs the refused message and takes it off the topic.

## Tests

The tests cover each refusal at each of the 2 entries, and an update of an open order with a note of 500 characters, which is stored.
