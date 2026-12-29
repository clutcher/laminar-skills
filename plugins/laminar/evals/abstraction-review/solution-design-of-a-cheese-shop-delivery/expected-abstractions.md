# solution-design-of-a-cheese-shop-delivery

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Solution design: cooled home delivery of the cheese shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-20 | `document:/` | |
| `document:/executive-summary` | Executive summary | 22-26 | `document:/` | |
| `document:/problem-and-constraints` | Problem and constraints | 28-40 | `document:/` | |
| `document:/options-considered` | Options considered | 42-52 | `document:/` | |
| `document:/proposed-solution` | Proposed solution | 54 | `document:/` | |
| `document:/proposed-solution/services` | Services | 56-68 | `document:/proposed-solution` | |
| `document:/proposed-solution/time-windows` | Time windows | 70-74 | `document:/proposed-solution` | |
| `document:/proposed-solution/what-a-cooled-box-costs` | What a cooled box costs | 76-80 | `document:/proposed-solution` | |
| `document:/proposed-solution/what-a-cooled-box-costs/the-delivery-planner-works-out-the-cooling-surcharge-which-is-4-euros-for-each` | The Delivery Planner works out the cooling surcharge, which is 4 euros for each box when the forecast of the day is above 22 degrees. | 80 | `document:/proposed-solution/what-a-cooled-box-costs` | The Delivery Planner works out the cooling surcharge, which is 4 euros for each box when the forecast of the day is above 22 degrees. |
| `document:/proposed-solution/packing` | Packing | 82-86 | `document:/proposed-solution` | |
| `document:/integration-and-data-flows` | Integration and data flows | 88 | `document:/` | |
| `document:/integration-and-data-flows/from-the-cart-to-the-cold-store` | From the cart to the cold store | 90-110 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/from-the-cart-to-the-cold-store/until-a-window-is-chosen-the-checkout-service-works-out-the-cooling-surcharge` | Until a window is chosen, the Checkout service works out the cooling surcharge itself and adds 4 euros for each box when the forecast of the day is above 22 degrees. | 92 | `document:/integration-and-data-flows/from-the-cart-to-the-cold-store` | Until a window is chosen, the Checkout service works out the cooling surcharge itself and adds 4 euros for each box when the forecast of the day is above 22 degrees. |
| `document:/integration-and-data-flows/tours-of-the-next-day` | Tours of the next day | 112-116 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/boxes-that-come-back` | Boxes that come back | 118-122 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/when-the-day-goes-wrong` | When the day goes wrong | 124-128 | `document:/integration-and-data-flows` | |
| `document:/schemas-and-diagrams` | Schemas and diagrams | 130-158 | `document:/` | |
| `document:/schemas-and-diagrams/tables-of-the-database` | Tables of the database | 160-181 | `document:/schemas-and-diagrams` | |
| `document:/schemas-and-diagrams/windows-in-the-api` | Windows in the API | 183-213 | `document:/schemas-and-diagrams` | |
| `document:/schemas-and-diagrams/planner-in-the-code` | Planner in the code | 215-232 | `document:/schemas-and-diagrams` | |
| `document:/operational-and-security-posture` | Operational and security posture | 234-242 | `document:/` | |
| `document:/rollout-and-risks` | Rollout and risks | 244-254 | `document:/` | |
| `document:/cost-and-effort` | Cost and effort | 256-258 | `document:/` | |
| `document:/open-questions` | Open questions | 260-263 | `document:/` | |
| `design:/order-and-delivery-platform/delivery-planner` | Delivery Planner | 26, 63, 72, 74, 80, 143, 220-231 | `design:/order-and-delivery-platform` | |
| `design:/better-boxes-same-parcel-company` | Better boxes, same parcel company | 48 | `document:/options-considered` | |
| `design:/cooled-courier-from-outside` | Cooled courier from outside | 49 | `document:/options-considered` | |
| `design:/vans-of-our-own` | Vans of our own | 50 | `document:/options-considered` | |
| `design:/order-and-delivery-platform/checkout-service` | checkout-service | 62, 74, 92, 94, 142 | `design:/order-and-delivery-platform` | |
| `design:/order-and-delivery-platform/checkout-service/carts` | carts | 62 | `design:/order-and-delivery-platform/checkout-service` | |
| `design:/order-and-delivery-platform/delivery-planner/slot-calendar` | slot_calendar | 63, 74 | `design:/order-and-delivery-platform/delivery-planner` | |
| `design:/order-and-delivery-platform/stock-service` | stock-service | 64, 94, 144 | `design:/order-and-delivery-platform` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock` | cheese_stock | 64, 94, 165-172 | `design:/order-and-delivery-platform/stock-service` | |
| `design:/order-and-delivery-platform/courier-service` | courier-service | 65, 128, 145 | `design:/order-and-delivery-platform` | |
| `design:/order-and-delivery-platform/courier-service/drivers` | drivers | 65, 122 | `design:/order-and-delivery-platform/courier-service` | |
| `design:/order-and-delivery-platform/returns-job` | returns-job | 66, 122, 146 | `design:/order-and-delivery-platform` | |
| `design:/counter-app` | Counter app | 74 | `document:/proposed-solution/time-windows` | |
| `design:/payment-provider` | Payment provider | 99, 149 | | |
| `design:/couriers-service` | Couriers service | 114 | `document:/integration-and-data-flows/tours-of-the-next-day` | |
| `design:/tour-stops` | tour_stops | 114, 174-180 | `document:/integration-and-data-flows/tours-of-the-next-day` | |
| `design:/cheese-buyer` | Cheese buyer | 140 | | |
| `design:/order-and-delivery-platform` | Order and delivery platform | 141 | | |
| `design:/order-and-delivery-platform/shop-database` | Shop database | 147 | `design:/order-and-delivery-platform` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/id` | id | 166 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/cheese-name` | cheese_name | 167 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/pieces` | pieces | 168 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/status` | status | 169 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/ripe-until` | ripe_until | 170 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/order-and-delivery-platform/stock-service/cheese-stock/cool-packs` | cool_packs | 171 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | |
| `design:/tour-stops/id` | id | 175 | `design:/tour-stops` | |
| `design:/tour-stops/stock-id` | stock_id | 176 | `design:/tour-stops` | |
| `design:/tour-stops/van-number` | van_number | 177 | `design:/tour-stops` | |
| `design:/tour-stops/place-in-tour` | place_in_tour | 178 | `design:/tour-stops` | |
| `design:/tour-stops/status` | status | 179 | `design:/tour-stops` | |
| `design:/deliveryslot` | DeliverySlot | 188-196 | | |
| `design:/deliveryslot/id` | id | 190 | `design:/deliveryslot` | |
| `design:/deliveryslot/day` | day | 191 | `design:/deliveryslot` | |
| `design:/deliveryslot/from` | from | 192-193 | `design:/deliveryslot` | |
| `design:/deliveryslot/until` | until | 194 | `design:/deliveryslot` | |
| `design:/deliveryslot/surcharge` | surcharge | 195 | `design:/deliveryslot` | |
| `design:/query` | Query | 198-200 | | |
| `design:/query/openslots` | openSlots | 199 | `design:/query` | |
| `design:/order-and-delivery-platform/delivery-planner/findopenslots` | findOpenSlots | 224-226 | `design:/order-and-delivery-platform/delivery-planner` | |
| `design:/order-and-delivery-platform/delivery-planner/reserveslot` | reserveSlot | 228-230 | `design:/order-and-delivery-platform/delivery-planner` | |
| `design:/warm-box-alert` | Warm box alert | 238 | `document:/operational-and-security-posture` | |
| `design:/forecast-check` | Forecast check | 239 | `document:/operational-and-security-posture` | |
| `design:/address-log` | Address log | 240 | `document:/operational-and-security-posture` | |
| `design:/head-of-delivery` | Head of delivery | 252 | `document:/rollout-and-risks` | |
| `design:/head-of-the-cold-store` | Head of the cold store | 253 | `document:/rollout-and-risks` | |
| `design:/platform-lead` | Platform lead | 254 | `document:/rollout-and-risks` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| owns | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/checkout-service/carts` | 62 | carts |
| owns | `design:/order-and-delivery-platform/delivery-planner` | `design:/order-and-delivery-platform/delivery-planner/slot-calendar` | 63 | slot_calendar |
| owns | `design:/order-and-delivery-platform/stock-service` | `design:/order-and-delivery-platform/stock-service/cheese-stock` | 64 | cheese_stock |
| owns | `design:/order-and-delivery-platform/courier-service` | `design:/order-and-delivery-platform/courier-service/drivers` | 65 | drivers |
| writes | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/delivery-planner/slot-calendar` | 74 | the Checkout service reserves the window in the slot calendar through the Delivery Planner |
| calls | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/delivery-planner` | 74 | the Checkout service reserves the window in the slot calendar through the Delivery Planner |
| writes | `design:/counter-app` | `design:/order-and-delivery-platform/delivery-planner/slot-calendar` | 74 | moves a window in the slot calendar through the Delivery Planner |
| calls | `design:/counter-app` | `design:/order-and-delivery-platform/delivery-planner` | 74 | moves a window in the slot calendar through the Delivery Planner |
| writes | `design:/order-and-delivery-platform/stock-service` | `design:/order-and-delivery-platform/stock-service/cheese-stock` | 94 | The Stock service enters every delivery of the dairies into cheese_stock |
| writes | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/stock-service/cheese-stock` | 94 | A paid order changes cheese_stock too: the Checkout service lowers the count of each cheese in the order |
| calls | `design:/order-and-delivery-platform/checkout-service` | `design:/payment-provider` | 101 | C->>P: charge the card |
| calls | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/stock-service` | 103 | C->>S: take the sold pieces off the stock |
| calls | `design:/order-and-delivery-platform/stock-service` | `design:/order-and-delivery-platform/checkout-service` | 105 | S->>C: name the cheese that is missing |
| writes | `design:/couriers-service` | `design:/tour-stops` | 114 | it writes each stop with its place in the tour into tour_stops |
| writes | `design:/order-and-delivery-platform/returns-job` | `design:/order-and-delivery-platform/stock-service/cheese-stock` | 122 | It adds the pieces that are still good to cheese_stock with an update of its own |
| writes | `design:/order-and-delivery-platform/returns-job` | `design:/order-and-delivery-platform/courier-service/drivers` | 122 | The Returns job itself strikes a driver who comes back too late off drivers |
| writes | `design:/order-and-delivery-platform/courier-service` | `design:/tour-stops` | 128 | writes their new places into tour_stops itself |
| calls | `design:/cheese-buyer` | `design:/order-and-delivery-platform/checkout-service` | 151 | Rel(buyer, checkout, "Sends the cart", "HTTPS") |
| calls | `design:/order-and-delivery-platform/checkout-service` | `design:/order-and-delivery-platform/delivery-planner` | 152 | Rel(checkout, planner, "Asks for the open windows", "GraphQL") |
| calls | `design:/order-and-delivery-platform/checkout-service` | `design:/payment-provider` | 153 | Rel(checkout, payment, "Asks for the payment", "HTTPS") |
| writes | `design:/order-and-delivery-platform/stock-service` | `design:/order-and-delivery-platform/shop-database` | 154 | Rel(stock, db, "Saves the count of each cheese", "SQL") |
| reads | `design:/order-and-delivery-platform/courier-service` | `design:/order-and-delivery-platform/shop-database` | 155 | Rel(courier, db, "Reads the tour of a driver", "SQL") |
| reads | `design:/order-and-delivery-platform/returns-job` | `design:/order-and-delivery-platform/shop-database` | 156 | Rel(returns, db, "Reads the boxes that came back", "SQL") |
| depends | `design:/tour-stops` | `design:/order-and-delivery-platform/stock-service/cheese-stock` | 176 | stock_id INTEGER NOT NULL REFERENCES cheese_stock(id) |

## Possible pairs

| First | Second | Difference |
|---|---|---|
| `design:/order-and-delivery-platform/courier-service` | `design:/couriers-service` | the plural of 1 word |

## Not read

| Lines | Form | Reason |
|---|---|---|
| 107 | mermaid | a note |
| 206-212 | graphql | the brackets of the block do not balance |
