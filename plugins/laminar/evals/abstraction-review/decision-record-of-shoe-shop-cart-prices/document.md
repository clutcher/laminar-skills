---
title: "Decision record: hold cart prices for 15 minutes"
template: decision-record
status: draft
---

# Decision record: hold cart prices for 15 minutes

## Status

Accepted by the checkout team lead and the head of pricing.

## Context

The shoe shop changes prices several times a day during a sale. A customer who adds a pair of shoes to the cart can see a higher price at checkout, and the support team gets about 40 tickets each week about it. REQ-07 asks that the price a customer sees in the cart holds for a short time.

## Decision drivers

- The price a customer sees must be the price the customer pays.
- The shop must not sell below the cost price.

## Options considered

| Option | Description | Pros | Cons |
|---|---|---|---|
| Option A — Do nothing | the cart shows the current price, and checkout charges the price at the time of payment | no work | the tickets stay |
| Option B — Keep prices in the browser | the server stores each price quote in a quote table, and checkout reads the quote from that table | the price holds | 1 more table |
| Option C — Hold the sale price for the whole day | a price that drops in a sale stays until midnight | simple rule | the shop loses money on a price error |

## Decision

We will take option B and hold each cart price for 15 minutes.

- **Price Lock:** stores the quote of each cart line for 15 minutes, and lowers the price of the cart line when the shop price falls during those 15 minutes.

## Consequences

Checkout gets 1 more read for each cart line. The pricing team must set no price below the cost price, because a quote holds that price for 15 minutes.

- **Quote cleanup:** a job that runs each hour, deletes the expired quotes, and sends an email to each customer whose quote expired with a cart that was not paid.
- **Quote table:** holds 1 row per cart line with the price, the time of the quote and the cart id.
- **Email subject line:** the subject of the email about an expired quote reads "Your cart prices have changed", in the font of the shop newsletter.

## Confirmation

- **Checkout price complaints:** the number of support tickets each week that name a price change at checkout; the decision holds where it falls below 5 within 4 weeks.
- **Checkout time:** the median time of a checkout; the decision holds where it stays below 2 seconds with the 1 more read for each cart line.

## Links

- REQ-07 in the [PRD of the checkout](prd-checkout.md).
