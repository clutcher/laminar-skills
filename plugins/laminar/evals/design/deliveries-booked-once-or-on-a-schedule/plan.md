# Plan: deliveries booked once or on a schedule

A customer of the shop books the delivery of an order in 1 of 2 ways. A one-off delivery comes on 1 day that the customer picks. A recurring delivery comes every 1, 2 or 4 weeks from its first day, until the customer ends it. The next day of a recurring delivery is worked out from its last delivery and its interval, and where that day is a closed day of the shop, it moves to the next open day, while the day after it is worked out again from the interval and not from the moved day. A one-off delivery on a closed day is refused when it is booked.

The customer may also mark any delivery as fragile, so the driver carries the box by hand. A fragile delivery is booked, moved and listed in the same way as any other.

## Changes

1. Add the delivery in `com.example.shop.delivery`, booked for an order with `OrderRepository#getOrder`, with the operations that book a one-off delivery and a recurring delivery, end a recurring delivery, and answer the next day of a delivery after a given day. Closed days come from `ShopCalendar#isOpenOn`.
2. Add the list of the deliveries of the next 7 days for the drivers, with the order, the day and whether the box is fragile.
3. Tests: a one-off delivery booked and refused on a closed day, a recurring delivery every 2 weeks whose day falls on a closed day and moves, with the day after it on its interval, a recurring delivery ended, and a fragile delivery in the list of the drivers.
