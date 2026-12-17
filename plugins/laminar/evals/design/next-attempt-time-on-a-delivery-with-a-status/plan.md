# Plan: show customer service when the driver comes next

A customer calls and asks when the driver comes. The customer service page lists the deliveries of an order with their address and status. It now also shows 2 facts for each delivery: the time of the next attempt and the number of failed attempts.

The shop sets the time of the next attempt when it plans a delivery, when it releases a held delivery, and when the driver reports a failed attempt. The time is over once the driver leaves with the delivery or the shop holds it. A delivery goes out again after a failed attempt, as often as it takes. The page shows the time while the delivery is planned or waits for a new attempt, and shows it empty otherwise. The number goes up by 1 with each failed attempt, and the page shows it once an attempt has failed.

## Changes

1. `DeliveryService#planDelivery`, `DeliveryService#releaseDelivery` and `DeliveryService#recordFailedAttempt` take the time of the next attempt from their caller.
2. The shop stores the time of the next attempt and the number of failed attempts through `DeliveryRepository`.
3. Add the 2 facts to each entry that `DeliveryListService#listDeliveriesOfOrder` returns.
4. Tests: a planned delivery with its time, a delivery that is out with the driver, a delivery that waits after a second failed attempt, and a held delivery that is released with a new time.
