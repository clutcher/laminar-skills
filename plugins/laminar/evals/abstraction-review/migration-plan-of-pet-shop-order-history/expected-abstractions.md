# migration-plan-of-pet-shop-order-history

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Migration plan: the order history of the pet supply shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/summary` | Summary | 20-22 | `document:/` | |
| `document:/scope-and-blast-radius` | Scope and blast radius | 24-33 | `document:/` | |
| `document:/parity-and-verification-proof` | Parity and verification proof | 35-38 | `document:/` | |
| `document:/rollback-and-point-of-no-return` | Rollback and point of no return | 40-42 | `document:/` | |
| `document:/coexistence-and-backfill` | Coexistence and backfill | 44-54 | `document:/` | |
| `document:/cutover-sequence` | Cutover sequence | 56-62 | `document:/` | |
| `document:/communication-and-decommission` | Communication and decommission | 64-71 | `document:/` | |
| `document:/communication-and-decommission/notes-of-the-order-team` | Notes of the order team | 73-80 | `document:/communication-and-decommission` | |
| `document:/communication-and-decommission/customer-notice-per-country` | Customer notice per country | 82-88 | `document:/communication-and-decommission` | |
| `document:/open-questions` | Open questions | 90-92 | `document:/` | |
| `design:/old-order-database` | old order database | 22 | `document:/summary` | |
| `design:/new-order-store` | new order store | 22 | `document:/summary` | |
| `design:/orders` | orders | 28 | `document:/scope-and-blast-radius` | |
| `design:/order-lines` | order_lines | 28 | `document:/scope-and-blast-radius` | |
| `design:/order-payments` | order_payments | 28 | `document:/scope-and-blast-radius` | |
| `design:/order-history-page` | Order history page | 29 | `document:/scope-and-blast-radius` | |
| `design:/monthly-sales-report` | Monthly sales report | 30 | `document:/scope-and-blast-radius` | |
| `design:/reorder-reminder-job` | Reorder reminder job | 31 | `document:/scope-and-blast-radius` | |
| `design:/row-count-parity` | Row count parity | 37 | `document:/parity-and-verification-proof` | |
| `design:/shadow-read` | Shadow read | 38 | `document:/parity-and-verification-proof` | |
| `design:/read-new-order-store` | read-new-order-store | 42 | `document:/rollback-and-point-of-no-return` | |
| `design:/order-service` | order service | 46 | `document:/coexistence-and-backfill` | |
| `design:/dual-write` | Dual write | 46 | `document:/coexistence-and-backfill` | |
| `design:/backfill-order-history` | Backfill order history | 47 | `document:/coexistence-and-backfill` | |
| `design:/phase-1-write-to-both-stores` | Phase 1 — Write to both stores | 60 | `document:/cutover-sequence` | |
| `design:/phase-2-copy-the-old-orders` | Phase 2 — Copy the old orders | 61 | `document:/cutover-sequence` | |
| `design:/phase-3-read-from-the-new-store` | Phase 3 — Read from the new store | 62 | `document:/cutover-sequence` | |
| `design:/customer-notice` | Customer notice | 66 | `document:/communication-and-decommission` | |
| `design:/drop-old-tables` | Drop old tables | 67 | `document:/communication-and-decommission` | |
| `design:/support-briefing` | Support briefing | 68 | `document:/communication-and-decommission` | |
| `design:/notice-send-job` | Notice send job | 69 | `document:/communication-and-decommission` | |
| `design:/returned-email-job` | Returned email job | 70 | `document:/communication-and-decommission` | |
| `design:/notice-status-table` | Notice status table | 71 | `document:/communication-and-decommission` | |
| `design:/notice-status-table/send-time` | send time | 71 | `design:/notice-status-table` | |
| `design:/notice-status-table/return-reason` | return reason | 71 | `design:/notice-status-table` | |
| `design:/notice-for-france` | Notice for France | 84 | `document:/communication-and-decommission/customer-notice-per-country` | |
| `design:/notice-for-germany` | Notice for Germany | 85 | `document:/communication-and-decommission/customer-notice-per-country` | |
| `design:/notice-for-spain` | Notice for Spain | 86 | `document:/communication-and-decommission/customer-notice-per-country` | |
| `design:/notice-for-italy` | Notice for Italy | 87 | `document:/communication-and-decommission/customer-notice-per-country` | |
| `design:/notice-for-austria` | Notice for Austria | 88 | `document:/communication-and-decommission/customer-notice-per-country` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| reads | `design:/order-history-page` | `design:/new-order-store` | 29 | reads from the new store after phase 3 |
| reads | `design:/monthly-sales-report` | `design:/new-order-store` | 30 | reads from the new store after phase 3 |
| writes | `design:/order-service` | `design:/old-order-database` | 46 | the order service writes each new order to the old database and to the new store in 1 transaction |
| writes | `design:/order-service` | `design:/new-order-store` | 46 | the order service writes each new order to the old database and to the new store in 1 transaction |
| writes | `design:/backfill-order-history` | `design:/new-order-store` | 47 | copies the orders of the last 5 years into the new store in batches of 1,000 orders |
| writes | `design:/backfill-order-history` | `design:/old-order-database` | 47 | deletes each batch from the old database after it is copied |
| depends | `design:/order-service` | `design:/old-order-database` | 51 | OrderService[order service] --> Old[old order database] |
| depends | `design:/order-service` | `design:/new-order-store` | 52 | OrderService --> New[new order store] |
| depends | `design:/old-order-database` | `design:/new-order-store` | 53 | Old -->\|Backfill order history\| New |
| depends | `design:/phase-1-write-to-both-stores` | `design:/dual-write` | 60 | turn on Dual write |
| calls | `design:/phase-2-copy-the-old-orders` | `design:/backfill-order-history` | 61 | run Backfill order history |
| writes | `design:/notice-send-job` | `design:/notice-status-table` | 69 | writes the send time of each email into the Notice status table |
| writes | `design:/returned-email-job` | `design:/notice-status-table` | 70 | writes the return reason of each of them into the Notice status table |
| owns | `design:/notice-send-job` | `design:/notice-status-table/send-time` | 71 | send time, which only the Notice send job writes |
| owns | `design:/returned-email-job` | `design:/notice-status-table/return-reason` | 71 | return reason, which only the Returned email job writes |
