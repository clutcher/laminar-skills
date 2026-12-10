# deliveries-booked-once-or-on-a-schedule

## Level 1

- checkDesign: no defect
- Model path absent: FragileDelivery
- No file moves

## Level 2

- The one-off and the recurring delivery may each get a type under 1 general delivery, such as 2 cases of a sealed delivery or 2 types that implement it, because the recurring delivery holds an interval and an end that a one-off delivery never has. 1 delivery class with a kind and a closed switch in the rule of the next day passes too. The interval and the end of a recurring delivery stand only where the recurring delivery is.
- Fragile is 1 field of the delivery, a boolean or a value of a closed set of handling, and never a type of its own or a case of the delivery, because a fragile delivery differs in no rule of booking, moving or listing.
- The rule of the next day reads the closed days through `ShopCalendar#isOpenOn` and works the day after a moved day out from the interval, in 1 owner.
