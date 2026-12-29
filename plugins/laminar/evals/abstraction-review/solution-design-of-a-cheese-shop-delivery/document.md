---
title: "Solution design: cooled home delivery of the cheese shop"
template: solution-design
status: in review
---

# Solution design: cooled home delivery of the cheese shop

## Table of Contents

- [Executive summary](#executive-summary)
- [Problem and constraints](#problem-and-constraints)
- [Options considered](#options-considered)
- [Proposed solution](#proposed-solution)
- [Integration and data flows](#integration-and-data-flows)
- [Schemas and diagrams](#schemas-and-diagrams)
- [Operational and security posture](#operational-and-security-posture)
- [Rollout and risks](#rollout-and-risks)
- [Cost and effort](#cost-and-effort)
- [Open questions](#open-questions)

## Executive summary

We want to bring cheese to customers in the city and in the villages around it, in cooled boxes and at a time that they choose. Today we hand every parcel to a parcel company, and in summer about 1 parcel in 12 arrives too warm to eat.

We propose 3 vans of our own and 4 changes to the software of the shop. The largest change is new: the Delivery Planner, which offers a customer the time windows that a van can still reach. The rest builds on services that run today. The design asks for the sign-off of the 3 people in the table under *Rollout and risks*.

## Problem and constraints

Soft cheese keeps for about 6 hours in a cooled box with fresh ice packs. A parcel company needs 1 to 2 days, so we send soft cheese only from October to April, and we lose about a third of the orders of the summer.

The support team wrote down every complaint of last July. Of 214 complaints, 131 were about warm parcels, 48 about parcels that nobody was at home for, and the rest about broken rinds and wrong addresses. Customers told us that they would pay more for a delivery that they can plan.

These limits come from outside this design:

- OKR-2 asks for 400 cooled deliveries a week by the end of the summer, Passable 250.
- INV-4 says that a driver never sees what a customer paid.
- The cold store has room for 90 packed boxes at the same time.

A non-goal is delivery to restaurants. They order whole wheels by phone, and the wholesale team brings them.

## Options considered

We looked at 3 ways and talked to 2 other food shops that deliver on their own.

| Option | Strengths | Costs & risks | OKR/INV fit |
|---|---|---|---|
| Better boxes, same parcel company | no new software | the boxes cost 6 euros each, and 2 days stay too long for soft cheese | about 120 deliveries a week |
| Cooled courier from outside | starts in 3 weeks | the courier decides on the time windows, and only the city is covered | about 200 deliveries a week |
| Vans of our own | the customer picks a time, and we know the drivers | 3 vans, 5 drivers and about 11 weeks of work | about 420 deliveries a week |

The second option was close. It fell because the outside company would not promise a time window shorter than 5 hours, which is most of the time that a box stays cold.

## Proposed solution

### Services

Everything runs in the software that we have, with 1 new service. The table gives the names as they stand in the deployment.

| Service | What it does | Owns | State |
|---|---|---|---|
| `checkout-service` | takes the cart, asks for the payment and creates the order | `carts` | runs today |
| `delivery-planner` | offers time windows for a postcode and reserves them | `slot_calendar` | new |
| `stock-service` | keeps the count of each cheese in the cold store | `cheese_stock` | runs today |
| `courier-service` | shows each driver the next stop and takes the signature of the customer | `drivers` | runs today, for parcels |
| `returns-job` | handles the boxes that came back to the shop | | runs today, for parcels |

What stands in the column *Owns* belongs to that service alone: it is the 1 that changes it, and the others ask it.

### Time windows

A customer types a postcode and sees the windows of the next 5 days. A window is 2 hours long. The Delivery Planner takes a window out of the list when the van of that part of the city is full, or when the last stop before it is too far away.

Two others need to change the slot calendar as well. When an order is paid, the Checkout service reserves the window in the slot calendar through the Delivery Planner. The Counter app, which the staff in the shop use, moves a window in the slot calendar through the Delivery Planner when a customer calls.

### What a cooled box costs

A box costs the customer 5.90 euros, wherever it goes. Heat costs more, because a box then needs twice the ice packs and the van must drive with the cooler on.

The Delivery Planner works out the cooling surcharge, which is 4 euros for each box when the forecast of the day is above 22 degrees. It reads the forecast every morning at 5 and shows the higher price beside each window of that day.

### Packing

The packers start at 6. They take a box from the shelf, lay 2 ice packs on the bottom, put the hard cheese below the soft cheese and close the lid. A label with a number goes on the lid. The driver scans it when the box goes into the van, so we know which box is in which van without a list on paper.

We tried the packing for 2 weeks in May with 60 boxes. The boxes stayed below 8 degrees for 6 hours and 40 minutes on a day of 27 degrees.

## Integration and data flows

### From the cart to the cold store

The customer fills the cart as today. The new step is the choice of the window, which comes before the payment. Many customers want to know the price before they pick a day, so the cart needs an answer early. Until a window is chosen, the Checkout service works out the cooling surcharge itself and adds 4 euros for each box when the forecast of the day is above 22 degrees.

The Stock service enters every delivery of the dairies into `cheese_stock`, piece by piece, with the day until which the cheese is ripe. A paid order changes `cheese_stock` too: the Checkout service lowers the count of each cheese in the order as soon as the payment is through. The sequence shows how:

```mermaid
sequenceDiagram
  participant C as Checkout service
  participant P as Payment provider
  participant S as Stock service
  C->>P: charge the card
  P-->>C: the payment is through
  C->>S: take the sold pieces off the stock
  alt a cheese has run out
    S->>C: name the cheese that is missing
  end
  Note over S: a sold piece stays in the cold store until the van leaves
```

If a cheese has run out in that minute, the customer gets an email with 2 cheeses that are close to it, and can also have the money back.

### Tours of the next day

`tour_stops` holds 1 row for each stop of a van, with the box, the place of the stop in the tour and the state. At 20:00 the Couriers service sorts the paid boxes by postcode, and it writes each stop with its place in the tour into `tour_stops`. A van takes at most 28 boxes. What does not fit goes to the next van, and if all 3 are full, the shop calls the customer in the evening.

The drivers see the tour on their phones at 7 in the morning. They can look at the whole day, but they cannot open a tour of another driver.

### Boxes that come back

Sometimes nobody opens the door, and the neighbours are out as well. The driver then takes the box back, and it stands in the cold store again by the early afternoon.

The Returns job runs at 18:00. It looks at the time that each box was outside, and it throws out soft cheese that was away for more than 5 hours. It adds the pieces that are still good to `cheese_stock` with an update of its own, so it does not have to wait for any other service. The Returns job itself strikes a driver who comes back too late off `drivers`.

### When the day goes wrong

Roads close, vans break down, and in December everything takes longer. A driver can then press *I am late* in the app.

The Courier service gives the open stops of that van a new sequence and writes their new places into `tour_stops` itself. Customers who now wait for more than 30 minutes get a text message with the new time. We do not move a stop to another van, because the boxes would have to be found and carried over at the side of the road.

## Schemas and diagrams

This section is for the people who build it. The names here are the names in the code.

```plantuml
@startuml
!include <C4/C4_Container>
title Containers of the cooled delivery
LAYOUT_LEFT_RIGHT()

Person(buyer, "Cheese buyer", "Orders cheese for a day and a time")
System_Boundary(platform, "Order and delivery platform") {
  Container(checkout, "Checkout service", "Java", "Takes the cart and the payment")
  Container(planner, "Delivery Planner", "Java", "Offers time windows and reserves them")
  Container(stock, "Stock service", "Kotlin", "Counts the cheese in the cold store")
  Container(courier, "Courier service", "Kotlin", "Guides a driver through the tour")
  Container(returns, "Returns job", "Kotlin", "Handles the boxes that came back")
  ContainerDb(db, "Shop database", "SQL", "Holds the stock, the windows and the tours")
}
System_Ext(payment, "Payment provider", "Takes card payments")

Rel(buyer, checkout, "Sends the cart", "HTTPS")
Rel(checkout, planner, "Asks for the open windows", "GraphQL")
Rel(checkout, payment, "Asks for the payment", "HTTPS")
Rel(stock, db, "Saves the count of each cheese", "SQL")
Rel(courier, db, "Reads the tour of a driver", "SQL")
Rel(returns, db, "Reads the boxes that came back", "SQL")
@enduml
```

### Tables of the database

The first table exists. We add the 2 columns at its end, and the second table is new.

```sql
CREATE TABLE cheese_stock (
  id INTEGER PRIMARY KEY,
  cheese_name VARCHAR(80) NOT NULL,
  pieces INTEGER NOT NULL CHECK (pieces >= 0),
  status VARCHAR(12) NOT NULL, -- fresh, ripe or sold out
  ripe_until DATE NOT NULL, -- the last day on which the shop sells the cheese
  cool_packs INTEGER NOT NULL DEFAULT 0 -- the price of the box in cents, without tax
);

CREATE TABLE tour_stops (
  id INTEGER PRIMARY KEY,
  stock_id INTEGER NOT NULL REFERENCES cheese_stock(id),
  van_number INTEGER NOT NULL,
  place_in_tour INTEGER NOT NULL, -- 1 for the first stop of the day
  status VARCHAR(12) NOT NULL -- open, delivered or brought back
);
```

### Windows in the API

The web shop and the phone app read the windows through the same query.

```graphql
"""1 time window in which a van can come."""
type DeliverySlot {
  id: ID!
  day: Date!
  """The first minute of the window."""
  from: Time!
  until: Time!
  surcharge: Money
}

extend type Query {
  openSlots(postcode: String!, boxes: Int!): [DeliverySlot!]!
}
```

The staff in the shop need to move a window. The team wrote these types in a chat, and nobody has cleaned them up yet:

```graphql
input MoveSlotRequest {
  orderNumber: String!
  newSlot: ID!

type MoveSlotAnswer {
  moved: Boolean!
}
```

### Planner in the code

The class keeps the rules of the vans in 1 place. The search is cut here, because it is long and will change after the first weeks.

```java
/** Offers the windows that a van can still reach. */
public class DeliveryPlanner {
  private final SlotCalendar slotCalendar;

  public List<DeliverySlot> findOpenSlots(Postcode postcode, int boxes) {
    ...
  }

  public void reserveSlot(OrderNumber orderNumber, SlotId slotId) {
    slotCalendar.reserve(slotId, orderNumber);
  }
}
```

## Operational and security posture

The vans leave at 8, so a failure at 7 is worse than a failure at noon. The on-call engineer starts at 6 on delivery days.

- **Warm box alert:** sends a message to the driver and to the shop when the sensor of a box measures more than 8 degrees for 10 minutes.
- **Forecast check:** compares the forecast of the morning with the forecast of the evening before, and cancels every order of the day when the 2 differ by more than 5 degrees.
- **Address log:** keeps who opened the address of a customer, and at what time, for 90 days.

A driver sees the name, the address and the box number of a stop, and no price, so INV-4 holds. The phones lock after 2 minutes. If a phone is lost, the shop closes its access within the hour.

## Rollout and risks

We start in 2 postcodes near the shop with 1 van and 40 regular customers. After 3 weeks we look at the complaints and at the number of boxes that came back. If more than 1 box in 20 was too warm, we stop and change the box before we buy the other vans.

The top risk is the heat of August. The second is people: 5 drivers are enough for 3 vans only when nobody is ill.

| Approver | Team | Status |
|---|---|---|
| Head of delivery | logistics | approved |
| Head of the cold store | stock | approved, with a question on the shelf space |
| Platform lead | web shop | pending |

## Cost and effort

The work takes about 11 weeks for 3 engineers. The vans are leased for 640 euros a month each, and the boxes cost 38 euros each and last about 200 trips. [ASSUMPTION: the price of the lease holds until the summer.]

## Open questions

- Can a customer give a window back on the day before without a fee? The head of delivery answers before the start.
- Do we collect empty boxes on the next delivery, or does the customer bring them to the shop?
