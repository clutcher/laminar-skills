# postmortem-of-a-furniture-shop-checkout-outage

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Postmortem: checkout charged old prices for 2 hours | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-17 | `document:/` | |
| `document:/summary` | Summary | 19-21 | `document:/` | |
| `document:/impact` | Impact | 23-29 | `document:/` | |
| `document:/timeline` | Timeline | 31-41 | `document:/` | |
| `document:/detection-and-response` | Detection and response | 43-45 | `document:/` | |
| `document:/contributing-factors` | Contributing factors | 47-51 | `document:/` | |
| `document:/contributing-factors/why-the-cache-served-old-prices` | Why the cache served old prices | 53-55 | `document:/contributing-factors` | |
| `document:/lessons` | Lessons | 57 | `document:/` | |
| `document:/lessons/what-went-well` | What went well | 59-63 | `document:/lessons` | |
| `document:/lessons/where-we-got-lucky` | Where we got lucky | 65-67 | `document:/lessons` | |
| `document:/action-items` | Action items | 69-75 | `document:/` | |
| `design:/orders-at-the-wrong-price` | Orders at the wrong price | 27 | `document:/impact` | |
| `design:/money-refunded` | Money refunded | 28 | `document:/impact` | |
| `design:/minutes-with-wrong-prices` | Minutes with wrong prices | 29 | `document:/impact` | |
| `design:/checkout-service` | Checkout service | 49 | `document:/contributing-factors` | |
| `design:/stock-cache` | Stock cache | 50, 51 | `document:/contributing-factors` | |
| `design:/add-retry-to-payment-client` | Add retry to payment client | 73 | `document:/action-items` | |
| `design:/empty-price-cache-on-publish` | Empty price cache on publish | 74 | `document:/action-items` | |
| `design:/alert-on-price-mismatch` | Alert on price mismatch | 75 | `document:/action-items` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| reads | `design:/checkout-service` | `design:/stock-cache` | 50 | checkout reads the prices from it |
