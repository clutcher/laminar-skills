---
title: "Reference of the backend of the lamp shop"
status: draft
---

# Reference of the backend of the lamp shop

The lamp shop sells and repairs lamps in 1 shop and online. This reference tells a new developer what the backend holds.

## Operations handbook

The team on call opens this handbook when the backend needs work.

### Deployment

The new version starts beside the old one, and the old one stops after 10 minutes.

### Configuration

All settings stand in 1 file for each environment, and a change needs a restart.

### Backup

The database is copied every night, and the copies stay for 30 days.

### Monitoring

14 alerts and 2 dashboards show how the backend is doing.

## `backend/`

The code of the backend stands in 1 folder.

- `backend/catalog/`: the products with their pictures and texts.
- `backend/cart/`: the carts of the customers and their lines.
- `backend/card-number-check.ts`: checks the last digit of a card number before a payment starts.
- `backend/payments/`: the payments and the refunds.

## Subscriptions and renewals

The office page calls these operations of the API.

| Operation | What it does |
|---|---|
| Start a subscription | creates a subscription for 1 customer and 1 box size |
| Cancel a subscription | ends the subscription after the next box |
| Renew a subscription | adds 12 more boxes to the subscription |
| Turn off the renewal | lets the subscription end after its last box |

## Workshop evenings

A guest reserves a seat for an evening in the workshop of the shop.

```java
public class Reservation {
  public void confirm() { ... }
  public void moveTo(LocalDate evening) { ... }
  public void cancel() { ... }
  public String guestEmail() { ... }
  public String guestPhone() { ... }
}
```

## Repairs

The workshop repairs lamps that a customer brings to the shop.

```graphql
type LampRepair {
  id: ID!
  receivedOn: Date!
  finishedOn: Date
  price: Money
  customerTown: String!
}
```

## Vouchers

The shop app and the till call these operations of the API.

| Operation | What it does |
|---|---|
| Create a voucher | makes a voucher with a code and an amount |
| Get a voucher | returns the voucher of a code |
| List the vouchers | returns all vouchers of a customer |
| Cancel a voucher | makes the code invalid |
| Redeem a voucher | takes the amount off the price of an order |

## `evening_tickets`

The shop sells tickets for its workshop evenings and writes this table.

| Column | What it holds |
|---|---|
| `first_name` | the first name |
| `last_name` | the last name |
| `email` | the address for the confirmation |
| `phone` | the number for a call on the day |
