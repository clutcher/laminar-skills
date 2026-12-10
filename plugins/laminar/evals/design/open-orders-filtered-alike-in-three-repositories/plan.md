# Plan: orders on hold are no longer open

The shop can now put an order on hold, such as while the address is checked, and an order on hold must not be picked, must not draw a reminder and must not count as open in the daily report. An order is open today where its status is placed or paid and it is not cancelled; from now on it must also not be on hold.

## Changes

1. Add the nullable column `held_since` to the table `shop_order`, which the staff set when they put an order on hold and clear when they release it. The operations that put an order on hold and release it are not part of this plan.
2. Leave out the orders on hold in the 3 queries that read the open orders: `PickingOrderRepository#findOrderIdsToPick`, `ReminderOrderRepository#findCustomerIdsWithOpenOrdersPlacedBefore` and `ReportOrderRepository#countOpenOrders`. Today each of them writes the filter of open orders itself.
3. Tests: for each of the 3 queries, an order on hold that it leaves out beside an open order that it keeps.
