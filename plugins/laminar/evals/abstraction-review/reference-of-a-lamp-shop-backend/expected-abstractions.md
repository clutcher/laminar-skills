# reference-of-a-lamp-shop-backend

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Reference of the backend of the lamp shop | 6-8 | | |
| `document:/operations-handbook` | Operations handbook | 10-12 | `document:/` | |
| `document:/operations-handbook/deployment` | Deployment | 14-16 | `document:/operations-handbook` | |
| `document:/operations-handbook/configuration` | Configuration | 18-20 | `document:/operations-handbook` | |
| `document:/operations-handbook/backup` | Backup | 22-24 | `document:/operations-handbook` | |
| `document:/operations-handbook/monitoring` | Monitoring | 26-28 | `document:/operations-handbook` | |
| `document:/backend` | backend/ | 30-37 | `document:/` | |
| `document:/subscriptions-and-renewals` | Subscriptions and renewals | 39-48 | `document:/` | |
| `document:/workshop-evenings` | Workshop evenings | 50-62 | `document:/` | |
| `document:/repairs` | Repairs | 64-76 | `document:/` | |
| `document:/vouchers` | Vouchers | 78-88 | `document:/` | |
| `document:/evening-tickets` | evening_tickets | 90-99 | `document:/` | |
| `design:/backend-catalog` | backend/catalog/ | 34 | `document:/backend` | |
| `design:/backend-cart` | backend/cart/ | 35 | `document:/backend` | |
| `design:/backend-card-number-check-ts` | backend/card-number-check.ts | 36 | `document:/backend` | |
| `design:/backend-payments` | backend/payments/ | 37 | `document:/backend` | |
| `design:/start-a-subscription` | Start a subscription | 45 | `document:/subscriptions-and-renewals` | |
| `design:/cancel-a-subscription` | Cancel a subscription | 46 | `document:/subscriptions-and-renewals` | |
| `design:/renew-a-subscription` | Renew a subscription | 47 | `document:/subscriptions-and-renewals` | |
| `design:/turn-off-the-renewal` | Turn off the renewal | 48 | `document:/subscriptions-and-renewals` | |
| `design:/reservation` | Reservation | 55-61 | | |
| `design:/reservation/confirm` | confirm | 56 | `design:/reservation` | |
| `design:/reservation/moveto` | moveTo | 57 | `design:/reservation` | |
| `design:/reservation/cancel` | cancel | 58 | `design:/reservation` | |
| `design:/reservation/guestemail` | guestEmail | 59 | `design:/reservation` | |
| `design:/reservation/guestphone` | guestPhone | 60 | `design:/reservation` | |
| `design:/lamprepair` | LampRepair | 69-75 | | |
| `design:/lamprepair/id` | id | 70 | `design:/lamprepair` | |
| `design:/lamprepair/receivedon` | receivedOn | 71 | `design:/lamprepair` | |
| `design:/lamprepair/finishedon` | finishedOn | 72 | `design:/lamprepair` | |
| `design:/lamprepair/price` | price | 73 | `design:/lamprepair` | |
| `design:/lamprepair/customertown` | customerTown | 74 | `design:/lamprepair` | |
| `design:/create-a-voucher` | Create a voucher | 84 | `document:/vouchers` | |
| `design:/get-a-voucher` | Get a voucher | 85 | `document:/vouchers` | |
| `design:/list-the-vouchers` | List the vouchers | 86 | `document:/vouchers` | |
| `design:/cancel-a-voucher` | Cancel a voucher | 87 | `document:/vouchers` | |
| `design:/redeem-a-voucher` | Redeem a voucher | 88 | `document:/vouchers` | |
| `design:/first-name` | first_name | 96 | `document:/evening-tickets` | |
| `design:/last-name` | last_name | 97 | `document:/evening-tickets` | |
| `design:/email` | email | 98 | `document:/evening-tickets` | |
| `design:/phone` | phone | 99 | `document:/evening-tickets` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
