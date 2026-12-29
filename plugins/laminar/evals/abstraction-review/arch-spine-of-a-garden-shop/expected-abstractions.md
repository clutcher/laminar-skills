# arch-spine-of-a-garden-shop

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Architecture spine: the online garden shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-20 | `document:/` | |
| `document:/context-and-inherited-invariants` | Context and inherited invariants | 22-30 | `document:/` | |
| `document:/design-paradigm-and-boundaries` | Design paradigm and boundaries | 32-48 | `document:/` | |
| `document:/design-paradigm-and-boundaries/order-service` | Order Service | 50-53, 39 | `document:/design-paradigm-and-boundaries` | |
| `document:/design-paradigm-and-boundaries/delivery-service` | Delivery Service | 55-58, 40 | `document:/design-paradigm-and-boundaries` | |
| `document:/design-paradigm-and-boundaries/nightly-stock-count-job` | Nightly stock count job | 60-64 | `document:/design-paradigm-and-boundaries` | |
| `document:/design-paradigm-and-boundaries/events` | Events | 66-68 | `document:/design-paradigm-and-boundaries` | |
| `document:/invariants-and-decisions` | Invariants and decisions | 70 | `document:/` | |
| `document:/invariants-and-decisions/ad-1-each-service-writes-only-its-own-tables` | AD-1 — Each service writes only its own tables | 72-76 | `document:/invariants-and-decisions` | A service reads the data of another service only through the operations of that service. |
| `document:/invariants-and-decisions/ad-2-stock-is-reserved-before-payment` | AD-2 — Stock is reserved before payment | 78-82 | `document:/invariants-and-decisions` | Place order reserves the stock of each order line before it takes the payment. |
| `document:/consistency-conventions` | Consistency conventions | 84-90 | `document:/` | |
| `document:/stack` | Stack | 92-97 | `document:/` | |
| `document:/structural-seed-and-operations` | Structural seed and operations | 99-101 | `document:/` | |
| `document:/contract-index` | Contract index | 103-111 | `document:/` | |
| `document:/capability-map` | Capability map | 113-119 | `document:/` | |
| `document:/explicitly-deferred-decisions` | Explicitly deferred decisions | 121-123 | `document:/` | |
| `document:/open-questions` | Open questions | 125-127 | `document:/` | |
| `design:/checkout-success` | Checkout success | 28 | `document:/context-and-inherited-invariants` | |
| `design:/delivery-on-the-promised-day` | Delivery on the promised day | 29 | `document:/context-and-inherited-invariants` | |
| `design:/a-customer-never-pays-for-a-plant-the-shop-cannot-deliver` | A customer never pays for a plant the shop cannot deliver | 30 | `document:/context-and-inherited-invariants` | |
| `design:/catalog-service` | Catalog Service | 38 | `document:/design-paradigm-and-boundaries` | |
| `design:/catalog-service/products` | products | 38 | `design:/catalog-service` | |
| `design:/catalog-service/categories` | categories | 38 | `design:/catalog-service` | |
| `design:/catalog-service/plant-care-texts` | plant care texts | 38 | `design:/catalog-service` | |
| `design:/carts` | carts | 39 | `document:/design-paradigm-and-boundaries/order-service` | |
| `design:/orders` | orders | 39 | `document:/design-paradigm-and-boundaries/order-service` | |
| `design:/order-lines` | order lines | 39 | `document:/design-paradigm-and-boundaries/order-service` | |
| `design:/delivery-slots` | delivery slots | 40 | `document:/design-paradigm-and-boundaries/delivery-service` | |
| `design:/van-routes` | van routes | 40 | `document:/design-paradigm-and-boundaries/delivery-service` | |
| `design:/stock-service/stock-levels-per-warehouse` | stock levels per warehouse | 41 | `design:/stock-service` | |
| `design:/place-order` | Place order | 52 | `document:/design-paradigm-and-boundaries/order-service` | |
| `design:/cancel-order` | Cancel order | 53 | `document:/design-paradigm-and-boundaries/order-service` | |
| `design:/get-delivery-slots` | Get delivery slots | 57 | `document:/design-paradigm-and-boundaries/delivery-service` | |
| `design:/book-delivery` | Book delivery | 58 | `document:/design-paradigm-and-boundaries/delivery-service` | |
| `design:/stock-service` | Stock Service | 41, 62 | `document:/design-paradigm-and-boundaries` | |
| `design:/run` | Run | 64 | `document:/design-paradigm-and-boundaries/nightly-stock-count-job` | |
| `design:/order-shipped` | Order shipped | 68 | `document:/design-paradigm-and-boundaries/events` | |
| `design:/ids` | IDs | 88 | `document:/consistency-conventions` | |
| `design:/dates` | Dates | 89 | `document:/consistency-conventions` | |
| `design:/money` | Money | 90 | `document:/consistency-conventions` | |
| `design:/server-runtime` | Server runtime | 96 | `document:/stack` | |
| `design:/relational-database` | Relational database | 97 | `document:/stack` | |
| `design:/order-placed` | Order placed | 107, 110 | `document:/contract-index` | |
| `design:/stock-level-changed` | Stock level changed | 108, 111 | `document:/contract-index` | |
| `design:/checkout` | checkout | 117 | `document:/capability-map` | |
| `design:/stock` | stock | 118 | `document:/capability-map` | |
| `design:/delivery` | delivery | 119 | `document:/capability-map` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| owns | `design:/catalog-service` | `design:/catalog-service/products` | 38 | products |
| owns | `design:/catalog-service` | `design:/catalog-service/categories` | 38 | categories |
| owns | `design:/catalog-service` | `design:/catalog-service/plant-care-texts` | 38 | plant care texts |
| owns | `document:/design-paradigm-and-boundaries/order-service` | `design:/carts` | 39 | carts |
| owns | `document:/design-paradigm-and-boundaries/order-service` | `design:/orders` | 39 | orders |
| owns | `document:/design-paradigm-and-boundaries/order-service` | `design:/order-lines` | 39 | order lines |
| owns | `document:/design-paradigm-and-boundaries/delivery-service` | `design:/delivery-slots` | 40 | delivery slots |
| owns | `document:/design-paradigm-and-boundaries/delivery-service` | `design:/van-routes` | 40 | van routes |
| owns | `design:/stock-service` | `design:/stock-service/stock-levels-per-warehouse` | 41 | stock levels per warehouse |
| depends | `document:/design-paradigm-and-boundaries/order-service` | `design:/stock-service` | 45 | Order[Order Service] --> Stock[Stock Service] |
| depends | `document:/design-paradigm-and-boundaries/order-service` | `document:/design-paradigm-and-boundaries/delivery-service` | 46 | Order --> Delivery[Delivery Service] |
| depends | `document:/design-paradigm-and-boundaries/order-service` | `design:/catalog-service` | 47 | Order --> Catalog[Catalog Service] |
| owns | `design:/stock-service` | `document:/design-paradigm-and-boundaries/nightly-stock-count-job` | 62 | The job belongs to the Stock Service |
| writes | `document:/design-paradigm-and-boundaries/order-service` | `design:/order-shipped` | 68 | the Order Service sends this event when the payment of an order is captured |
| writes | `document:/design-paradigm-and-boundaries/order-service` | `design:/order-placed` | 110 | the Order Service sends this event once, after it creates an order |
| writes | `design:/catalog-service` | `design:/stock-level-changed` | 111 | the Catalog Service sends this event each time a customer opens a product page |
