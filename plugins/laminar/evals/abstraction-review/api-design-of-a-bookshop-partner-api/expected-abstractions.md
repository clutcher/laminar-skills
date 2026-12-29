# api-design-of-a-bookshop-partner-api

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | API design: the partner API of the bookshop marketplace | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-17 | `document:/` | |
| `document:/consumers-and-use-cases` | Consumers and use cases | 19-21 | `document:/` | |
| `document:/auth-tenancy-and-rate-limits` | Auth, tenancy and rate limits | 23-25 | `document:/` | |
| `document:/resources-endpoints-and-events` | Resources, endpoints and events | 27-42 | `document:/` | |
| `document:/errors-and-edge-cases` | Errors and edge cases | 44-46 | `document:/` | |
| `document:/errors-and-edge-cases/cancel-order-by-the-partner` | Cancel order by the partner | 48-58 | `document:/errors-and-edge-cases` | |
| `document:/errors-and-edge-cases/ship-an-order` | Ship an order | 60-66 | `document:/errors-and-edge-cases` | |
| `document:/versioning-and-lifecycle` | Versioning and lifecycle | 68-70 | `document:/` | |
| `document:/contract-testing-and-sandbox` | Contract testing and sandbox | 72-81 | `document:/` | |
| `document:/open-questions` | Open questions | 83-85 | `document:/` | |
| `design:/list-orders` | List orders | 31 | `document:/resources-endpoints-and-events` | |
| `design:/get-order-status` | Get order status | 32 | `document:/resources-endpoints-and-events` | |
| `design:/validate-listing` | Validate listing | 33 | `document:/resources-endpoints-and-events` | |
| `design:/create-listing` | Create listing | 34 | `document:/resources-endpoints-and-events` | |
| `design:/confirm-shipment` | Confirm shipment | 35 | `document:/resources-endpoints-and-events` | |
| `design:/order-created` | order.created | 39 | `document:/resources-endpoints-and-events` | |
| `design:/order-shipped` | order.shipped | 40 | `document:/resources-endpoints-and-events` | |
| `design:/create-test-order` | Create test order | 78 | `document:/contract-testing-and-sandbox` | |
| `design:/reset-sandbox` | Reset sandbox | 79 | `document:/contract-testing-and-sandbox` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `document:/errors-and-edge-cases/ship-an-order` | `design:/confirm-shipment` | 64 | The partner calls Confirm shipment with the tracking number. |
| writes | `document:/errors-and-edge-cases/ship-an-order` | `design:/order-shipped` | 65 | The API sends the event order.shipped. |
