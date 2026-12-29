---
title: "Migration plan: the order history of the pet supply shop"
template: migration-plan
status: draft
---

# Migration plan: the order history of the pet supply shop

## Table of Contents

- [Summary](#summary)
- [Scope and blast radius](#scope-and-blast-radius)
- [Parity and verification proof](#parity-and-verification-proof)
- [Rollback and point of no return](#rollback-and-point-of-no-return)
- [Coexistence and backfill](#coexistence-and-backfill)
- [Cutover sequence](#cutover-sequence)
- [Communication and decommission](#communication-and-decommission)
- [Open questions](#open-questions)

## Summary

The pet supply shop moves the order history of its customers from the old order database to a new order store. The plan writes to both stores first, copies the old orders, proves parity, and then reads from the new store. The point of no return is the drop of the old tables.

## Scope and blast radius

| Part | Touched by the migration |
|---|---|
| `orders`, `order_lines`, `order_payments` | the 3 old tables, read and then dropped |
| Order history page | reads from the new store after phase 3 |
| Monthly sales report | reads from the new store after phase 3 |
| Reorder reminder job | reads the last order of each customer |

The shop accepts no data loss. The order history page may be slow for 1 hour during phase 3.

## Parity and verification proof

- **Row count parity:** compares the sum of the order amounts per day in the old database with the sum in the new store, and stops the migration where the 2 sums differ.
- **Shadow read:** for 1% of the order history requests, reads the orders from both stores and logs each difference with the order id.

## Rollback and point of no return

Up to phase 4, the rollback turns off the flag `read-new-order-store`, and the order history page reads from the old database again. After the old tables are dropped, a rollback needs the restore of the last backup.

## Coexistence and backfill

- **Dual write:** the order service writes each new order to the old database and to the new store in 1 transaction.
- **Backfill order history:** copies the orders of the last 5 years into the new store in batches of 1,000 orders, and deletes each batch from the old database after it is copied.

```mermaid
flowchart LR
  OrderService[order service] --> Old[old order database]
  OrderService --> New[new order store]
  Old -->|Backfill order history| New
```

## Cutover sequence

| Phase | Action | Entry gate | Parity check | Abort path | Owner |
|---|---|---|---|---|---|
| Phase 1 — Write to both stores | turn on Dual write | the new store passes its load test | none | turn off Dual write | order team |
| Phase 2 — Copy the old orders | run Backfill order history | Dual write runs for 1 day with no error | Row count parity | stop the backfill | order team |
| Phase 3 — Read from the new store | the order history page and the reports read from the new store, and the writes still go to both stores | Shadow read shows 0 differences for 7 days | Shadow read | turn off `read-new-order-store` | order team |

## Communication and decommission

- **Customer notice:** an email to every customer that says the order history page may be slow for 1 hour, and that resets the password of each customer, so each customer must choose a new password at the next sign-in.
- **Drop old tables:** after 30 days with no shadow read difference, the order team drops the 3 old order tables.
- **Support briefing:** a note to the support team with the dates of each phase and the steps of the rollback.
- **Notice send job:** sends the emails to the customers in batches of 500, and writes the send time of each email into the Notice status table.
- **Returned email job:** reads the emails that come back each hour, and writes the return reason of each of them into the Notice status table.
- **Notice status table:** holds, for each email, its send time, which only the Notice send job writes, and its return reason, which only the Returned email job writes.

### Notes of the order team

- The reorder reminder job pauses each night from 22:00 to 06:00 during phase 2.
- The old database server goes to the warehouse team after the drop.
- The help page on order history gets 2 new screenshots.
- The finance team closes the month 1 day later in the month of phase 3.
- The test suite of the order service still loads the fixtures of the old tables.
- The monthly sales report gets the new logo of the shop.

### Customer notice per country

- **Notice for France:** in French, sent on the day before phase 3, with the link to the help page in French.
- **Notice for Germany:** in German, sent on the day before phase 3, with the link to the help page in German.
- **Notice for Spain:** in Spanish, sent on the day before phase 3, with the link to the help page in Spanish.
- **Notice for Italy:** in Italian, sent on the day before phase 3, with the link to the help page in Italian.
- **Notice for Austria:** in German, sent on the day before phase 3, with the link to the help page in German.

## Open questions

- Does the reorder reminder job read the new store from phase 3? The order team answers before phase 3.
