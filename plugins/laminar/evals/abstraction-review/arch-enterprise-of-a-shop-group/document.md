---
title: "Enterprise architecture: the shops of the home goods group"
template: arch-enterprise
status: draft
---

# Enterprise architecture: the shops of the home goods group

## Table of Contents

- [Context and program bounds](#context-and-program-bounds)
- [Domain ownership and sovereignty](#domain-ownership-and-sovereignty)
- [Cross-domain contracts and topology](#cross-domain-contracts-and-topology)
- [Shared platform and telemetry](#shared-platform-and-telemetry)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and program bounds

The home goods group sells furniture, lamps and kitchen goods through 3 channels: an online shop, 12 stores, and a wholesale portal for business buyers. This program joins the 3 channels on shared customer and stock data. It serves the [program ticket](program-one-shop.md) and the [program PRD](prd-program-one-shop.md).

| ID | Handle | Bound |
|---|---|---|
| OKR-1 | Orders that a store can collect | Passable 60%, Good 80% |
| INV-1 | Customer data stays in the country of the customer | binary |

## Domain ownership and sovereignty

| Initiative | Domain | Owns as system of record |
|---|---|---|
| INIT-01 | Customer Accounts | customer profiles, consents, addresses |
| INIT-02 | Stock | stock levels per store and per warehouse |
| INIT-03 | Wholesale | business buyers, their price lists and their credit limits |

## Cross-domain contracts and topology

| Contract | Version | From | To | Description |
|---|---|---|---|---|
| Customer API | v2 | Customer Accounts | every channel | reads and changes a customer profile |
| Store stock feed | v1 | each store | Stock | a file that each store sends at 22:00 with the sales of the day per product; it holds no stock level |
| Price list | v3 | Wholesale | business buyers | the prices that Wholesale publishes to its buyers each Monday |

```mermaid
flowchart LR
  Stores -->|Store stock feed| Stock
  Accounts[Customer Accounts] -->|Customer API| Channels
  Wholesale -->|Price list| Buyers
```

## Shared platform and telemetry

- **Identity:** signs in staff and customers, issues the access tokens, and keeps the audit trail of each sign-in.
- **Event bus:** carries the events between the domains, and keeps each event for 7 days.

## Invariants and decisions

### AD-1 — Each domain is the only writer of its data

- **Binds:** all
- **Prevents:** 2 domains that change 1 record with no signal to each other.
- **Rule:** A domain changes the data of another domain only through the contract of that domain.

### AD-2 — Stores read customer data only through the Customer API

- **Binds:** INIT-01, INIT-02
- **Prevents:** a store that shows an old address.
- **Rule:** Each store copies the whole customer table every night, and the tills read the customers from that copy.

### AD-3 — Sales reach the finance domain each day

- **Binds:** all
- **Prevents:** a month end that misses the sales of a channel.
- **Rule:** Every channel sends the Daily sales report to the finance domain.
- **Daily sales report:** a stream of events, 1 per sale, that the channel sends within 1 second of the sale.

### AD-4 — Stores keep selling when the network is down

- **Binds:** INIT-02
- **Prevents:** a store that cannot sell while the network is down.
- **Rule:** Each till keeps the prices and the stock of its store, and sends its sales when the network is back.
- **Offline till prices:** while the network is down, the price of each product is the last price that reached the till.

### AD-5 — A store sets no price of its own

- **Binds:** INIT-02
- **Prevents:** a price in a store that the group never set.
- **Store price rule:** a sale with no network takes, for each product, the price that reached the till last.
- **Price of a returned product:** a till refunds a returned product at the price that the Store price rule charged at the sale.

## Stack

| Name | Version |
|---|---|
| Event bus | 3.7 |
| Identity server | 25 |

## Explicitly deferred decisions

- The schema of the store tills is left to INIT-02, and it is revisited before the second wave of stores.

## Open questions

- Does the wholesale portal use the Identity of the group or its own sign-in? The platform team answers before INIT-03 starts.
