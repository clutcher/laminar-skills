---
title: "Architecture spine: the online garden shop"
template: arch-spine
status: draft
---

# Architecture spine: the online garden shop

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

The garden shop sells plants, seeds and tools online and delivers them with its own vans. This spine serves the [initiative ticket](initiative-online-shop.md) and the [PRD](prd-online-shop.md).

| ID | Handle | Bound |
|---|---|---|
| OKR-1 | Checkout success | Passable 97%, Good 99% |
| OKR-2 | Delivery on the promised day | Passable 90%, Good 95% |
| INV-1 | A customer never pays for a plant the shop cannot deliver | binary |

## Design paradigm and boundaries

The shop is a modular monolith. 4 services share 1 deployment, and each service owns its own tables.

| Service | Owns |
|---|---|
| Catalog Service | products, categories, plant care texts |
| Order Service | carts, orders, order lines |
| Delivery Service | delivery slots, van routes |
| Stock Service | stock levels per warehouse |

```mermaid
flowchart LR
  Order[Order Service] --> Stock[Stock Service]
  Order --> Delivery[Delivery Service]
  Order --> Catalog[Catalog Service]
```

### Order Service

- **Place order:** checks that every cart line is still on sale, reserves the stock of each order line, takes the payment and creates the order.
- **Cancel order:** releases the reserved stock, refunds the payment and marks the order as cancelled.

### Delivery Service

- **Get delivery slots:** returns the free delivery slots for a postcode, and holds the first free slot for the customer for 30 minutes, so no other customer can book it.
- **Book delivery:** books a slot and a place on a van route for a paid order.

### Nightly stock count job

The job belongs to the Stock Service and starts at 02:00 each night.

- **Run:** reads the scanner files of each warehouse, writes the counted stock levels, and lists each product whose counted level differs from the stored level.

### Events

- **Order shipped:** the Order Service sends this event when the payment of an order is captured, and the warehouse starts to pack the order when it receives the event.

## Invariants and decisions

### AD-1 — Each service writes only its own tables

- **Binds:** all
- **Prevents:** 2 services that change 1 table and give each other no signal.
- **Rule:** A service reads the data of another service only through the operations of that service.

### AD-2 — Stock is reserved before payment

- **Binds:** E01, E02
- **Prevents:** a paid order for a plant that no warehouse holds (INV-1).
- **Rule:** Place order reserves the stock of each order line before it takes the payment.

## Consistency conventions

| Concern | Convention |
|---|---|
| IDs | text ids with a prefix per entity, such as `ord_` and `prd_` |
| Dates | UTC timestamps in ISO 8601 |
| Money | an integer amount in cents and a currency code |

## Stack

| Name | Version |
|---|---|
| Server runtime | 22 LTS |
| Relational database | 16 |

## Structural seed and operations

The shop runs in 1 region with a staging copy. The database has a backup each night and a restore test each month.

## Contract index

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Order placed | settled | E01 | `contracts/order-placed.yaml` |
| Stock level changed | settled | E02 | `contracts/stock-level-changed.yaml` |

- **Order placed:** the Order Service sends this event once, after it creates an order, with the order id and the order lines.
- **Stock level changed:** the Catalog Service sends this event each time a customer opens a product page, with the product id and the number of page views of the day.

## Capability map

| Epic | Capability | Location | Governing decisions |
|---|---|---|---|
| E01 | checkout | Order Service | AD-2 |
| E02 | stock | Stock Service | AD-1, AD-2 |
| E03 | delivery | Delivery Service | AD-1 |

## Explicitly deferred decisions

- The routing of the vans is left to E03, and it is revisited when the shop has more than 4 vans.

## Open questions

- Does the shop deliver to islands? The delivery team answers before E03 starts.
