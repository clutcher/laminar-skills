# decision-record-of-shoe-shop-cart-prices

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Decision record: hold cart prices for 15 minutes | 7 | | |
| `document:/status` | Status | 9-11 | `document:/` | |
| `document:/context` | Context | 13-15 | `document:/` | |
| `document:/decision-drivers` | Decision drivers | 17-20 | `document:/` | |
| `document:/options-considered` | Options considered | 22-28 | `document:/` | |
| `document:/decision` | Decision | 30-34 | `document:/` | |
| `document:/consequences` | Consequences | 36-42 | `document:/` | |
| `document:/confirmation` | Confirmation | 44-47 | `document:/` | |
| `document:/links` | Links | 49-51 | `document:/` | |
| `design:/option-a-do-nothing` | Option A — Do nothing | 26 | `document:/options-considered` | |
| `design:/option-b-keep-prices-in-the-browser` | Option B — Keep prices in the browser | 27 | `document:/options-considered` | |
| `design:/option-c-hold-the-sale-price-for-the-whole-day` | Option C — Hold the sale price for the whole day | 28 | `document:/options-considered` | |
| `design:/price-lock` | Price Lock | 34 | `document:/decision` | |
| `design:/quote-cleanup` | Quote cleanup | 40 | `document:/consequences` | |
| `design:/quote-table` | Quote table | 41 | `document:/consequences` | |
| `design:/email-subject-line` | Email subject line | 42 | `document:/consequences` | |
| `design:/checkout-price-complaints` | Checkout price complaints | 46 | `document:/confirmation` | |
| `design:/checkout-time` | Checkout time | 47 | `document:/confirmation` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|

## Checking texts

| Lines | Text |
|---|---|
| 46 | the decision holds where it falls below 5 within 4 weeks. |
| 47 | the decision holds where it stays below 2 seconds with the 1 more read for each cart line. |
