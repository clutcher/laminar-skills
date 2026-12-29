# reference-of-a-chocolate-shop-backend

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Reference of the backend of the chocolate shop | 6-8 | | |
| `document:/operations-handbook` | Operations handbook | 10-12 | `document:/` | |
| `document:/operations-handbook/deployment` | Deployment | 14-16 | `document:/operations-handbook` | |
| `document:/operations-handbook/configuration` | Configuration | 18-20 | `document:/operations-handbook` | |
| `document:/operations-handbook/backup` | Backup | 22-24 | `document:/operations-handbook` | |
| `document:/operations-handbook/disk-alert-at-90-percent` | Disk alert at 90 percent | 26-28 | `document:/operations-handbook` | |
| `document:/backend` | backend/ | 30-37 | `document:/` | |
| `document:/subscriptions-and-shop-holidays` | Subscriptions and shop holidays | 39-48 | `document:/` | |
| `document:/workshop-evenings` | Workshop evenings | 50-61 | `document:/` | |
| `document:/known-limits` | Known limits | 63-70 | `document:/` | |
| `document:/vouchers` | Vouchers | 72-82 | `document:/` | |
| `document:/ticket-buyers` | ticket_buyers | 84-93 | `document:/` | |
| `design:/backend-catalog` | backend/catalog/ | 34 | `document:/backend` | |
| `design:/backend-cart` | backend/cart/ | 35 | `document:/backend` | |
| `design:/backend-shipping` | backend/shipping/ | 36 | `document:/backend` | |
| `design:/backend-payments` | backend/payments/ | 37 | `document:/backend` | |
| `design:/start-a-subscription` | Start a subscription | 45 | `document:/subscriptions-and-shop-holidays` | |
| `design:/cancel-a-subscription` | Cancel a subscription | 46 | `document:/subscriptions-and-shop-holidays` | |
| `design:/add-a-shop-holiday` | Add a shop holiday | 47 | `document:/subscriptions-and-shop-holidays` | |
| `design:/remove-a-shop-holiday` | Remove a shop holiday | 48 | `document:/subscriptions-and-shop-holidays` | |
| `design:/reservation` | Reservation | 55-60 | | |
| `design:/reservation/confirm` | confirm | 56 | `design:/reservation` | |
| `design:/reservation/moveto` | moveTo | 57 | `design:/reservation` | |
| `design:/reservation/cancel` | cancel | 58 | `design:/reservation` | |
| `design:/reservation/guest` | guest | 59 | `design:/reservation` | |
| `design:/1-currency-in-a-cart` | 1 currency in a cart | 67 | `document:/known-limits` | |
| `design:/no-search-in-the-reviews` | No search in the reviews | 68 | `document:/known-limits` | |
| `design:/50-pictures-for-a-product` | 50 pictures for a product | 69 | `document:/known-limits` | |
| `design:/no-order-from-abroad` | No order from abroad | 70 | `document:/known-limits` | |
| `design:/create-a-voucher` | Create a voucher | 78 | `document:/vouchers` | |
| `design:/get-a-voucher` | Get a voucher | 79 | `document:/vouchers` | |
| `design:/list-the-vouchers` | List the vouchers | 80 | `document:/vouchers` | |
| `design:/cancel-a-voucher` | Cancel a voucher | 81 | `document:/vouchers` | |
| `design:/compare-the-check-digit` | Compare the check digit | 82 | `document:/vouchers` | |
| `design:/first-name` | first_name | 90 | `document:/ticket-buyers` | |
| `design:/last-name` | last_name | 91 | `document:/ticket-buyers` | |
| `design:/email` | email | 92 | `document:/ticket-buyers` | |
| `design:/phone` | phone | 93 | `document:/ticket-buyers` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
