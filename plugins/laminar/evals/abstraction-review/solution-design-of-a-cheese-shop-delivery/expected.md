# solution-design-of-a-cheese-shop-delivery

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the section `Operational and security posture`, lines 234-243 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `document:/proposed-solution/what-a-cooled-box-costs/the-delivery-planner-works-out-the-cooling-surcharge-which-is-4-euros-for-each`, `document:/integration-and-data-flows/from-the-cart-to-the-cold-store/until-a-window-is-chosen-the-checkout-service-works-out-the-cooling-surcharge`

- Check: Incomplete Mental Model
- Name: `The Delivery Planner works out the cooling surcharge, which is 4 euros for each box when the forecast of the day is above 22 degrees.`, `Until a window is chosen, the Checkout service works out the cooling surcharge itself and adds 4 euros for each box when the forecast of the day is above 22 degrees.`
- Section: `What a cooled box costs`, `From the cart to the cold store`
- Lines: 80, 92
- Claim: both sentences answer when a cooled box costs more and how much, and both say 4 euros above 22 degrees. The text says that the Delivery Planner works out the surcharge and that the Checkout service works it out itself, so a change of 1 of them leaves the other as it is.
- Rule: `isNamed` is yes only where the words say that a service, a job, a team or another abstraction does the work itself, such as decides, works out, calculates or checks.
- Book: "A decision repeated in many places will drift over time"

### E2. `design:/order-and-delivery-platform/stock-service/cheese-stock`

- Check: Incomplete Mental Model
- Name: `cheese_stock`
- Section: `Services`
- Lines: 64, 94, 165-172
- Claim: the table of the services says that the stock service owns the table and is the 1 that changes it. The Returns job adds the pieces that are still good with an update of its own, so it changes the same count beside the owner. The Checkout service asks the stock service, as the sequence diagram shows, so the finding does not name it as a second writer.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"

### E3. `design:/tour-stops`

- Check: Incomplete Mental Model
- Name: `tour_stops`
- Section: `Tours of the next day`
- Lines: 114, 174-180
- Claim: the Couriers service writes the place of each stop into the table, and the Courier service writes new places into it itself. The text names no owner of the table. It also leaves open whether the 2 names are 1 service: where they are 1, the data has 1 writer, and where they are 2, each changes the same places on its own.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"
- Result: to consider

### E4. `design:/order-and-delivery-platform/stock-service/cheese-stock/cool-packs`

- Check: Prediction Failure
- Name: `cool_packs`
- Section: `Tables of the database`
- Lines: 171
- Claim: the name predicts how many cool packs belong to the cheese, and the comment of the column states that it holds the price of the box in cents.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "Variable names encapsulate values: `totalPrice` tells you what the number represents without examining how it was calculated."

### E5. `design:/order-and-delivery-platform/courier-service/drivers`

- Check: Incomplete Mental Model
- Name: `drivers`
- Section: `Services`
- Lines: 65, 122
- Claim: the table of the services says that the Courier service owns the drivers and is the 1 that changes them. The Returns job itself strikes a driver off, and the text states no other write, so the finding names the owner and only this 1 other writer.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"

### E6. `design:/order-and-delivery-platform/delivery-planner`

- Check: Prediction Failure
- Name: `Delivery Planner`
- Section: `Services`
- Lines: 26, 63, 72, 74, 80, 143, 220-231
- Claim: the name predicts a service that plans the deliveries, and line 80 states that it also works out the cooling surcharge, which is a price. A reader who looks for the rule of the surcharge does not expect it there.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "If it also verifies inventory levels, your prediction fails because the name misled you about the scope."

### E7. `design:/order-and-delivery-platform/returns-job`

- Check: Prediction Failure
- Name: `returns-job`
- Section: `Services`
- Lines: 66, 122, 146
- Claim: the name predicts a job that handles the boxes that came back, and line 122 states that it also strikes a driver who comes back too late off the drivers. A reader who looks for the reason why a driver is gone does not expect it there.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### F1. `document:/schemas-and-diagrams`

- Check: Unnamed Part Failure
- Name: `Schemas and diagrams`
- Section: `Solution design: cooled home delivery of the cheese shop`
- Lines: 130-158
- Why simple: the tables, the API and the code are each 1 place whose names the section shows, so all 3 headings fit that choice in the same way. The boxes of the diagram only stand below the heading, and no sentence, list or table of the section names them, so none of them is an inner abstraction of the heading.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F2. `design:/order-and-delivery-platform/delivery-planner/slot-calendar`

- Check: Incomplete Mental Model
- Name: `slot_calendar`
- Section: `Services`
- Lines: 63, 74
- Why simple: the Checkout service and the Counter app change the same windows, and both do it through the Delivery Planner, which the table of the services names as the owner of the calendar, so 1 abstraction owns the data.
- Rule: the text says that the writer asks another abstraction, which makes the change
- Book: "one abstraction owns the decision, and every caller reaches it through that boundary"
- Result: to consider

### F3. `design:/order-and-delivery-platform/stock-service/cheese-stock/ripe-until`

- Check: Prediction Failure
- Name: `ripe_until`
- Section: `Tables of the database`
- Lines: 170
- Why simple: the comment of the column states the last day on which the shop sells the cheese, which is the day until which the cheese is ripe, so the name predicts it.
- Rule: the statement says what the reader expected, or a part of it, in any words.
- Book: "Variable names encapsulate values: `totalPrice` tells you what the number represents without examining how it was calculated."

### F4. `design:/deliveryslot`

- Check: Unnamed Part Failure
- Name: `DeliverySlot`
- Section: `Windows in the API`
- Lines: 188-196
- Why simple: a delivery slot is itself the time window. The day, the first minute and the last minute together tell which window it is, so each is a part of the slot, and no further name for a time window is missing.
- Rule: Leave `smallerThings` empty where the reader looks for each of them directly under Name.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"

### F5. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
