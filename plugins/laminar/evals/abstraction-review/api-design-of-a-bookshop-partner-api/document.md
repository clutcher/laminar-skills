---
title: "API design: the partner API of the bookshop marketplace"
template: api-design
status: draft
---

# API design: the partner API of the bookshop marketplace

## Table of Contents

- [Consumers and use cases](#consumers-and-use-cases)
- [Auth, tenancy and rate limits](#auth-tenancy-and-rate-limits)
- [Resources, endpoints and events](#resources-endpoints-and-events)
- [Errors and edge cases](#errors-and-edge-cases)
- [Versioning and lifecycle](#versioning-and-lifecycle)
- [Contract testing and sandbox](#contract-testing-and-sandbox)
- [Open questions](#open-questions)

## Consumers and use cases

The bookshop runs a marketplace where partner shops sell used books. A partner lists its books, receives the orders for them and ships the parcels. About 300 partners use the API, most of them through a small script that runs every 15 minutes.

## Auth, tenancy and rate limits

Each partner has 1 live API key and 1 sandbox key. A key sees only the listings and the orders of its partner. A key may send 120 requests per minute; above that the API answers 429 with a `Retry-After` header.

## Resources, endpoints and events

| Operation | Method and path | Description |
|---|---|---|
| List orders | `GET /v1/orders` | returns the orders of the partner, newest first, 50 per page, with a cursor for the next page |
| Get order status | `GET /v1/orders/{id}/status` | returns the status of the order, and marks the order as seen by the partner, which stops the reminder emails to the partner |
| Validate listing | `POST /v1/listings/validate` | checks the title, the condition and the price of a listing, and publishes the listing on the marketplace when every field is valid |
| Create listing | `POST /v1/listings` | creates a listing from the title, the condition, the price and an idempotency key |
| Confirm shipment | `POST /v1/orders/{id}/shipment` | stores the tracking number and sets the order to shipped |

| Event | Description |
|---|---|
| `order.created` | sent once when a customer pays for a book of the partner, with the order id and the book |
| `order.shipped` | sent once when the partner confirms the shipment, with the order id and the tracking number |

Each event carries an HMAC signature in the header `X-Signature`. The API sends an event again after 1, 5 and 30 minutes until the partner answers 200.

## Errors and edge cases

Every error has 1 body: `code`, `message`, `type` and `requestId`. A second request with the same idempotency key returns the result of the first request.

### Cancel order by the partner

`POST /v1/orders/{id}/cancel` cancels an order that the partner cannot ship.

1. Where the order is already shipped, the API answers 409 and changes nothing.
2. Where the order is older than 48 hours, the API answers 409, unless the partner sends the reason `book-damaged`.
3. Where the customer paid with a voucher, the API gives the voucher back in place of a refund, unless the voucher has expired.
4. Where the partner cancelled more than 3 orders this month, the API sets the partner to the state `under-review`.
5. Where the partner is in the state `under-review`, the API also hides every listing of the partner until the marketplace team clears the partner.
6. Where the order holds more than 1 book, the API cancels only the books of the request, and the order stays open for the other books.
7. The API sends the event `order.cancelled` and an email to the customer.

### Ship an order

1. The partner packs the books of the order.
2. The partner sends the parcel with a carrier.
3. The partner calls Confirm shipment with the tracking number.
4. The API sends the event `order.shipped`.
5. The customer gets the tracking number by email.

## Versioning and lifecycle

The version stands in the path. A new field is no breaking change. A breaking change gets a new version, and the old version stays for 12 months after the notice.

## Contract testing and sandbox

The sandbox has the same endpoints as the live API, and no warehouse and no customer sees its data.

| Operation | Method and path | Description |
|---|---|---|
| Create test order | `POST /sandbox/v1/test-orders` | creates an order in the sandbox for a listing of the partner, which no customer pays and no partner ships |
| Reset sandbox | `POST /sandbox/v1/reset` | deletes the test orders and the test listings of the partner in the sandbox, and replaces the live API key of the partner with a new key |

The CI of the bookshop checks each response of the sandbox against the contract file `partner-api.yaml` beside this document.

## Open questions

- Do partners need an event when a customer cancels an order? The marketplace team answers before version 2.
