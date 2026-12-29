---
title: "Postmortem: checkout charged old prices for 2 hours"
template: postmortem
status: draft
---

# Postmortem: checkout charged old prices for 2 hours

## Table of Contents

- [Summary](#summary)
- [Impact](#impact)
- [Timeline](#timeline)
- [Detection and response](#detection-and-response)
- [Contributing factors](#contributing-factors)
- [Lessons](#lessons)
- [Action items](#action-items)

## Summary

On the first day of the spring sale, the checkout of the furniture shop charged the prices of the day before for 2 hours. The shop refunded the difference to every customer who paid too much.

## Impact

| Measure | Value | Source |
|---|---|---|
| Orders at the wrong price | 412 | order table |
| Money refunded | 9,870 euros | payment report |
| Minutes with wrong prices | 124 | timeline below |

## Timeline

All times are in UTC.

| Time | Event |
|---|---|
| 06:00 | the pricing team publishes the sale prices |
| 06:02 | the product pages show the sale prices |
| 06:05 | the first order at the old price |
| 07:40 | a customer writes to support that the cart and the payment show 2 prices |
| 08:09 | the on-call engineer empties the stock cache, and checkout charges the sale prices |

## Detection and response

A customer found the error, not an alert. The on-call engineer needed 29 minutes to find which cache held the old prices.

## Contributing factors

- **Checkout service:** takes the cart, asks the payment provider for a charge, and creates the order.
- **Stock cache:** holds the price of each product for 10 minutes, and checkout reads the prices from it.
- The stock cache did not empty itself when the pricing team published the sale prices, so it kept the old prices.

### Why the cache served old prices

The cache kept each price until its time ran out, and the time of each entry started again with each read. During the sale every product was read many times each minute, so no entry ran out.

## Lessons

### What went well

- No alert fired, and a customer had to tell support.
- The on-call engineer did not know which cache held the prices.
- The refund script was written during the incident.

### Where we got lucky

The error started at 06:00, when few customers order, so only 412 orders had the wrong price.

## Action items

| Action | Owner | Due | Factor | Kind |
|---|---|---|---|---|
| Add retry to payment client: the payment client tries a failed charge 3 times, and turns off the fraud check during the retries | checkout team | 2 weeks | slow payments during the sale | mitigates |
| Empty price cache on publish: the pricing service empties every cached price when it publishes new prices | pricing team | 1 week | the cache kept old prices | prevents |
| Alert on price mismatch: an alert when the cart price and the charged price of an order differ | checkout team | 1 week | no alert fired | detects |
