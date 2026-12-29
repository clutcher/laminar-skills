---
title: "Reference of the backend of the chocolate shop"
status: draft
---

# Reference of the backend of the chocolate shop

The chocolate shop sells its boxes in 1 shop and online. This reference tells a new developer what the backend holds.

## Operations handbook

The team on call opens this handbook when the backend needs work.

### Deployment

The new version starts beside the old one, and the old one stops after 10 minutes.

### Configuration

All settings stand in 1 file for each environment, and a change needs a restart.

### Backup

The database is copied every night, and the copies stay for 30 days.

### Disk alert at 90 percent

1 of the 14 alerts of the monitoring: it sends a message when the disk is almost full.

## `backend/`

The code of the backend stands in 1 folder.

- `backend/catalog/`: the products with their pictures and texts.
- `backend/cart/`: the carts of the customers and their lines.
- `backend/shipping/`: the parcels and their labels.
- `backend/payments/`: the payments and the refunds.

## Subscriptions and shop holidays

The office page calls these operations of the API.

| Operation | What it does |
|---|---|
| Start a subscription | creates a subscription for 1 customer and 1 box size |
| Cancel a subscription | ends the subscription after the next box |
| Add a shop holiday | marks a day on which the shop is closed |
| Remove a shop holiday | opens the shop again on that day |

## Workshop evenings

A guest reserves a seat for an evening in the workshop of the shop.

```java
public class Reservation {
  public void confirm() { ... }
  public void moveTo(LocalDate evening) { ... }
  public void cancel() { ... }
  public Guest guest() { ... }
}
```

## Known limits

The team accepts these limits until next year.

- **1 currency in a cart:** a customer who pays in 2 currencies makes 2 orders.
- **No search in the reviews:** a customer reads the reviews page by page.
- **50 pictures for a product:** the office page refuses the next picture.
- **No order from abroad:** the address form takes only addresses of the country.

## Vouchers

The shop app and the till call these operations of the API.

| Operation | What it does |
|---|---|
| Create a voucher | makes a voucher with a code and an amount |
| Get a voucher | returns the voucher of a code |
| List the vouchers | returns all vouchers of a customer |
| Cancel a voucher | makes the code invalid |
| Compare the check digit | works out the last digit of a code again when a customer redeems it |

## `ticket_buyers`

The shop sells tickets for its workshop evenings and writes this table.

| Column | What it holds |
|---|---|
| `first_name` | the first name |
| `last_name` | the last name |
| `email` | the address for the confirmation |
| `phone` | the number for a call on the day |
