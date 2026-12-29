# api-design-of-a-bicycle-workshop

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | API design: bookings and repairs of the bicycle workshop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-17 | `document:/` | |
| `document:/consumers-and-use-cases` | Consumers and use cases | 19-24 | `document:/` | |
| `document:/auth-tenancy-and-rate-limits` | Auth, tenancy and rate limits | 26-28 | `document:/` | |
| `document:/resources-endpoints-and-events` | Resources, endpoints and events | 30 | `document:/` | |
| `document:/resources-endpoints-and-events/receipts` | Receipts | 32-51 | `document:/resources-endpoints-and-events` | |
| `document:/resources-endpoints-and-events/offers` | Offers | 53-67 | `document:/resources-endpoints-and-events` | |
| `document:/resources-endpoints-and-events/bookings-and-repairs` | Bookings and repairs | 69-179 | `document:/resources-endpoints-and-events` | |
| `document:/errors-and-edge-cases` | Errors and edge cases | 181-189 | `document:/` | |
| `document:/versioning-and-lifecycle` | Versioning and lifecycle | 191-193 | `document:/` | |
| `document:/contract-testing-and-sandbox` | Contract testing and sandbox | 195-222 | `document:/` | |
| `document:/open-questions` | Open questions | 224-226 | `document:/` | |
| `design:/phone-app` | phone app | 21, 23, 28 | `document:/consumers-and-use-cases` | |
| `design:/wall-screen` | wall screen | 21, 24, 28 | `document:/consumers-and-use-cases` | |
| `design:/get-v1-customers-id-repair-ids` | GET /v1/customers/{id}/repair-ids | 23 | `document:/consumers-and-use-cases` | |
| `design:/get-v1-receipts-number` | GET /v1/receipts/{number} | 37-49 | | |
| `design:/get-v1-receipts-number/number` | number | 43 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/repairid` | repairId | 44 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/total` | total | 45 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/paidon` | paidOn | 46 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/cardbrand` | cardBrand | 47 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/cardlastdigits` | cardLastDigits | 48 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-receipts-number/cardexpireson` | cardExpiresOn | 49 | `design:/get-v1-receipts-number` | |
| `design:/get-v1-offers-number` | GET /v1/offers/{number} | 57-65 | `document:/resources-endpoints-and-events/offers` | |
| `design:/get-v1-offers-number/number` | number | 61 | `design:/get-v1-offers-number` | |
| `design:/get-v1-offers-number/repairid` | repairId | 62 | `design:/get-v1-offers-number` | |
| `design:/get-v1-offers-number/total` | total | 63 | `design:/get-v1-offers-number` | |
| `design:/get-v1-offers-number/validuntil` | validUntil | 64 | `design:/get-v1-offers-number` | |
| `design:/get-v1-offers-number/note` | note | 65 | `design:/get-v1-offers-number` | |
| `design:/workshop-api-yaml` | workshop-api.yaml | 71, 197 | `document:/resources-endpoints-and-events/bookings-and-repairs` | |
| `design:/get-v1-bookings` | GET /v1/bookings | 79-97 | | |
| `design:/get-v1-bookings/day` | day | 83-88 | `design:/get-v1-bookings` | |
| `design:/get-v1-bookings/200` | 200 | 90-97 | `design:/get-v1-bookings` | |
| `design:/get-v1-repairs` | GET /v1/repairs | 98-116 | | |
| `design:/get-v1-repairs/ids` | ids | 102-107 | `design:/get-v1-repairs` | |
| `design:/get-v1-repairs/200` | 200 | 109-116 | `design:/get-v1-repairs` | |
| `design:/post-v1-repairs-id-pickup-messages` | POST /v1/repairs/{id}/pickup-messages | 117-122 | | |
| `design:/post-v1-repairs-id-pickup-messages/200` | 200 | 121-122 | `design:/post-v1-repairs-id-pickup-messages` | |
| `design:/booking` | Booking | 125-146 | | |
| `design:/booking/id` | id | 128-129 | `design:/booking` | |
| `design:/booking/day` | day | 130-132 | `design:/booking` | |
| `design:/booking/work` | work | 133-135 | `design:/booking` | |
| `design:/booking/state` | state | 136-137 | `design:/booking` | |
| `design:/booking/street` | street | 138-140 | `design:/booking` | |
| `design:/booking/housenumber` | houseNumber | 141-142 | `design:/booking` | |
| `design:/booking/postcode` | postcode | 143-144 | `design:/booking` | |
| `design:/booking/town` | town | 145-146 | `design:/booking` | |
| `design:/bookingstate` | BookingState | 147-150 | | |
| `design:/bookingstate/requested` | requested | 150 | `design:/bookingstate` | |
| `design:/bookingstate/confirmed` | confirmed | 150 | `design:/bookingstate` | |
| `design:/bookingstate/cancelled` | cancelled | 150 | `design:/bookingstate` | |
| `design:/bookingstate/missed` | missed | 150 | `design:/bookingstate` | |
| `design:/repair` | Repair | 151-162 | | |
| `design:/repair/id` | id | 154-155 | `design:/repair` | |
| `design:/repair/bookingid` | bookingId | 156-157 | `design:/repair` | |
| `design:/repair/state` | state | 158-159 | `design:/repair` | |
| `design:/repair/readyon` | readyOn | 160-162 | `design:/repair` | |
| `design:/repairstate` | RepairState | 163-166 | | |
| `design:/repairstate/waiting` | waiting | 166 | `design:/repairstate` | |
| `design:/repairstate/in-work` | in_work | 166 | `design:/repairstate` | |
| `design:/repairstate/ready` | ready | 166 | `design:/repairstate` | |
| `design:/repairstate/invoice-unpaid` | invoice_unpaid | 166 | `design:/repairstate` | |
| `design:/branchaddress` | BranchAddress | 167-178 | | |
| `design:/branchaddress/street` | street | 171-172 | `design:/branchaddress` | |
| `design:/branchaddress/housenumber` | houseNumber | 173-174 | `design:/branchaddress` | |
| `design:/branchaddress/postcode` | postcode | 175-176 | `design:/branchaddress` | |
| `design:/branchaddress/town` | town | 177-178 | `design:/branchaddress` | |
| `design:/sandbox` | sandbox | 197 | `document:/contract-testing-and-sandbox` | |
| `design:/test-run` | test run | 197 | `document:/contract-testing-and-sandbox` | |
| `design:/get-sandbox-v1-runs-number` | GET /sandbox/v1/runs/{number} | 199-209 | `document:/contract-testing-and-sandbox` | |
| `design:/get-sandbox-v1-runs-number/number` | number | 203 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/startedat` | startedAt | 204 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/endedat` | endedAt | 205 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/failedchecks` | failedChecks | 206 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/mailserver` | mailServer | 207 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/mailport` | mailPort | 208 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-runs-number/mailsender` | mailSender | 209 | `design:/get-sandbox-v1-runs-number` | |
| `design:/get-sandbox-v1-customers-id` | GET /sandbox/v1/customers/{id} | 213-220 | `document:/contract-testing-and-sandbox` | |
| `design:/get-sandbox-v1-customers-id/id` | id | 217 | `design:/get-sandbox-v1-customers-id` | |
| `design:/get-sandbox-v1-customers-id/name` | name | 218 | `design:/get-sandbox-v1-customers-id` | |
| `design:/get-sandbox-v1-customers-id/email` | email | 219 | `design:/get-sandbox-v1-customers-id` | |
| `design:/get-sandbox-v1-customers-id/phone` | phone | 220 | `design:/get-sandbox-v1-customers-id` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| reads | `design:/phone-app` | `design:/get-v1-customers-id-repair-ids` | 23 | The app reads the ids of the repairs from GET /v1/customers/{id}/repair-ids |
| calls | `design:/phone-app` | `design:/get-v1-repairs` | 23 | it calls GET /v1/repairs?ids= once for each id |
| calls | `design:/wall-screen` | `design:/get-v1-bookings` | 24 | the screen calls GET /v1/bookings?day= every 5 minutes |
| depends | `design:/get-v1-bookings` | `design:/booking` | 97 | $ref: "#/components/schemas/Booking" |
| depends | `design:/get-v1-repairs` | `design:/repair` | 116 | $ref: "#/components/schemas/Repair" |
| depends | `design:/booking` | `design:/bookingstate` | 137 | $ref: "#/components/schemas/BookingState" |
| depends | `design:/repair` | `design:/repairstate` | 159 | $ref: "#/components/schemas/RepairState" |
| reads | `design:/test-run` | `design:/sandbox` | 197 | a test run compares the answers of the sandbox |
| reads | `design:/test-run` | `design:/workshop-api-yaml` | 197 | compares the answers of the sandbox with workshop-api.yaml |
