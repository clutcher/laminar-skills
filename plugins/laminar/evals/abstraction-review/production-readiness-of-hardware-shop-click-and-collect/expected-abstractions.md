# production-readiness-of-hardware-shop-click-and-collect

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Production readiness: click and collect of the hardware shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-17 | `document:/` | |
| `document:/summary` | Summary | 19-21 | `document:/` | |
| `document:/service-and-criticality` | Service and criticality | 23-28 | `document:/` | |
| `document:/dependency-and-failure-modes` | Dependency and failure modes | 30-45 | `document:/` | |
| `document:/capacity-and-scaling-limits` | Capacity and scaling limits | 47-49 | `document:/` | |
| `document:/observability-and-alerting` | Observability and alerting | 51-55 | `document:/` | |
| `document:/recovery-and-security-hygiene` | Recovery and security hygiene | 57-65 | `document:/` | |
| `document:/launch-blockers-and-verdict` | Launch blockers and verdict | 67-74 | `document:/` | |
| `design:/click-and-collect-service` | click and collect service | 25 | `document:/service-and-criticality` | |
| `design:/book-collection-slot` | Book collection slot | 27 | `document:/service-and-criticality` | |
| `design:/cancel-collection` | Cancel collection | 28 | `document:/service-and-criticality` | |
| `design:/store-stock-api` | Store stock API | 34 | `document:/dependency-and-failure-modes` | |
| `design:/payment-provider` | Payment provider | 35 | `document:/dependency-and-failure-modes` | |
| `design:/store-locator` | Store locator | 36, 38 | `document:/dependency-and-failure-modes` | |
| `design:/click-and-collect` | click and collect | 42 | | |
| `design:/high-checkout-latency` | High checkout latency | 53 | `document:/observability-and-alerting` | |
| `design:/slots-per-store-dashboard` | Slots per store dashboard | 54 | `document:/observability-and-alerting` | |
| `design:/booking-table` | booking table | 59, 60 | `document:/recovery-and-security-hygiene` | |
| `design:/nightly-backup` | Nightly backup | 59 | `document:/recovery-and-security-hygiene` | |
| `design:/restore-drill` | Restore drill | 60 | `document:/recovery-and-security-hygiene` | |
| `design:/disable-click-and-collect` | Disable click and collect | 61 | `document:/recovery-and-security-hygiene` | |
| `design:/reporting-database` | Reporting database | 63 | `document:/recovery-and-security-hygiene` | |
| `design:/store-report-job` | Store report job | 64 | `document:/recovery-and-security-hygiene` | |
| `design:/click-and-collect-service/pickup-status-table` | Pickup status table | 65 | `design:/click-and-collect-service` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `design:/click-and-collect-service` | `design:/store-locator` | 38 | the service also calls it to send the pickup SMS to the customer |
| depends | `design:/click-and-collect` | `design:/store-stock-api` | 42 | CC[click and collect] --> Stock[Store stock API] |
| depends | `design:/click-and-collect` | `design:/payment-provider` | 43 | CC --> Pay[Payment provider] |
| depends | `design:/click-and-collect` | `design:/store-locator` | 44 | CC --> Locator[Store locator] |
| reads | `design:/nightly-backup` | `design:/booking-table` | 59 | copies the booking table to the reporting database every 15 minutes |
| writes | `design:/nightly-backup` | `design:/reporting-database` | 59 | copies the booking table to the reporting database every 15 minutes |
| writes | `design:/store-report-job` | `design:/reporting-database` | 64 | each night writes the bookings of the day into the reporting database |
| writes | `design:/click-and-collect-service` | `design:/click-and-collect-service/pickup-status-table` | 65 | the service writes the state ready |
| owns | `design:/click-and-collect-service` | `design:/click-and-collect-service/pickup-status-table` | 65 | the click and collect service makes every change of it |

## Possible pairs

| First | Second | Difference |
|---|---|---|
| `design:/click-and-collect-service` | `design:/click-and-collect` | 1 name has 1 more word at its end |
