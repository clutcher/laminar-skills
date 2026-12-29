---
title: "Production readiness: click and collect of the hardware shop"
template: production-readiness
status: draft
---

# Production readiness: click and collect of the hardware shop

## Table of Contents

- [Summary](#summary)
- [Service and criticality](#service-and-criticality)
- [Dependency and failure modes](#dependency-and-failure-modes)
- [Capacity and scaling limits](#capacity-and-scaling-limits)
- [Observability and alerting](#observability-and-alerting)
- [Recovery and security hygiene](#recovery-and-security-hygiene)
- [Launch blockers and verdict](#launch-blockers-and-verdict)

## Summary

Verdict: Conditional Go. The click and collect service is tier 2. The top risks are the restore of the booking table, which is unverified, and the store locator, which has no timeout. The checkout lead and the head of stores sign off.

## Service and criticality

The click and collect service lets a customer pay online and collect the goods in a store 2 hours later. When it is down, customers can still order for delivery. The target is 99.5% of bookings answered within 800 ms. The store systems team is on call.

- **Book collection slot:** checks that the store holds every item of the cart, reserves the items in the store for 48 hours, and books a pickup time.
- **Cancel collection:** releases the reserved items and refunds the payment.

## Dependency and failure modes

| Dependency | Timeout | Retry | Degraded behavior | Status |
|---|---|---|---|---|
| Store stock API | 300 ms | 1 retry | the store is shown as out of stock | pass |
| Payment provider | 2 s | none | the booking fails with a message | pass |
| Store locator | none | none | none | gap |

- **Store locator:** gives the address and the opening hours of each store, and the service also calls it to send the pickup SMS to the customer.

```mermaid
flowchart LR
  CC[click and collect] --> Stock[Store stock API]
  CC --> Pay[Payment provider]
  CC --> Locator[Store locator]
```

## Capacity and scaling limits

The load test reached 180 bookings per minute, 6 times the peak of last December. The first resource to saturate is the connection pool of the booking database, at 40 connections. Unverified: the behavior above 200 bookings per minute.

## Observability and alerting

- **High checkout latency:** pages the on-call engineer when the error rate of the collection bookings is above 2% for 5 minutes.
- **Slots per store dashboard:** shows the free pickup slots of each store for the next 2 days.
- Each log line carries the booking id and the trace id.

## Recovery and security hygiene

- **Nightly backup:** copies the booking table to the reporting database every 15 minutes.
- **Restore drill:** each quarter the team restores the booking table into staging from the latest backup and measures the time it takes.
- **Disable click and collect:** a feature flag that hides click and collect on every product page and in the cart.
- Status of the restore: unverified, because no restore drill has run yet.
- **Reporting database:** holds a copy of the bookings, which the monthly store reports read.
- **Store report job:** each night writes the bookings of the day into the reporting database.
- **Pickup status table:** holds the state of each pickup, and the click and collect service makes every change of it: the service writes the state ready, and it writes the state collected when a till asks it to.

## Launch blockers and verdict

| Finding | Severity | Launch blocker? | Owner | Mitigation / acceptance |
|---|---|---|---|---|
| Store locator has no timeout | high | yes | store systems team | add a 500 ms timeout before launch |
| Restore unverified | medium | no | store systems team | run the first restore drill in the first month |

Verdict: Conditional Go, after the timeout of the store locator.
