---
title: "Architecture spine: the online fabric shop"
template: arch-spine
status: draft
---

# Architecture spine: the online fabric shop

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Main flows](#main-flows)
- [Contract index](#contract-index)
- [Structural seed and operations](#structural-seed-and-operations)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

The shop sells fabric by the length. It cuts most orders from rolls in its own store, and 4 mills weave the rest to order.

| ID | Handle | Bound |
|---|---|---|
| OKR-1 | Orders cut on the same day | Passable 85%, Good 95% |
| INV-1 | A customer never gets 2 pieces where they ordered 1 length | binary |

## Design paradigm and boundaries

The shop is a set of 3 services behind 1 web shop. The table says what each part is for.

| Part | Purpose |
|---|---|
| Web shop | shows the fabrics and takes the order |
| Order Service | holds the rules of an order and its price |
| Fabric Service | keeps the fabrics, their prices and the length that is left on each roll |
| Mill Gateway | turns an order into the message form of each mill, and the answer of the mill back into ours |
| Price list import | reads the price list of a mill into the Fabric Service |

## Invariants and decisions

### AD-1 — What can be cut from a roll

- **Binds:** Fabric Service, Web shop
- **Prevents:** an order that no roll can fill in 1 piece (INV-1).
- **Rule:** The Fabric Service refuses a cut that leaves less than 50 centimetres on the roll. The Web shop shows the longest cut that the Fabric Service gives.

### AD-2 — The price of a large order at a mill

- **Binds:** Mill Gateway
- **Prevents:** a price at the mill that is higher than the price that we agreed.
- **Rule:** The Mill Gateway takes 8 percent off the price of an order above 40 metres before it sends the order to the mill. The Order Service does not know this price.

### AD-3 — The words of the mills

- **Binds:** Mill Gateway
- **Prevents:** the word of 1 mill in the code of the shop.
- **Rule:** The Mill Gateway turns the colour code of a mill into our colour name, by the table that the Fabric Service keeps.

## Main flows

### Place an order

The Order Service creates an order only after the Fabric Service has reserved the length. The people who cut see only orders that the Order Service has created.

```mermaid
sequenceDiagram
  participant W as Web shop
  participant O as Order Service
  participant F as Fabric Service
  W->>O: place the order
  O->>F: reserve the length on a roll
  alt the length is reserved
    F-->>O: the number of the roll
    O-->>W: your order is placed
  else the Fabric Service does not answer
    O-->>W: thank you, we cut your fabric today
  end
```

### Order a sample

```mermaid
sequenceDiagram
  participant W as Web shop
  participant F as Fabric Service
  W->>F: take 1 sample out of the drawer
  alt a sample is there
    F-->>W: the sample is on its way
  else the drawer is empty
    F-->>W: there is no sample of this fabric today
  end
```

### Show a page of fabrics

A page shows 30 fabrics. The Web shop has the names and the pictures in its own search index, and the price comes from the Fabric Service, which keeps all prices in 1 table.

```mermaid
sequenceDiagram
  participant W as Web shop
  participant F as Fabric Service
  par each of the 30 fabrics, all at the same time
    W->>F: GET /fabrics/{code}/price
    F-->>W: the price of the fabric
  end
```

### Import a price list

The Price list import reads the file of a mill in 1 go. It goes through the rows of the file, turns each row into a price in our currency, and then writes all prices into the Fabric Service with 1 request.

## Contract index

The Web shop reads the fabrics through this schema.

```graphql
"""A fabric that the shop sells."""
type Fabric {
  code: ID!
  name: String!
  availability: FabricAvailability!
  washing: FabricWashing!
}

"""Whether a customer can get the fabric."""
enum FabricAvailability {
  """At least 1 roll is in the store."""
  IN_STORE
  """A mill weaves it after the order."""
  WOVEN_TO_ORDER
  """Nobody weaves it any more."""
  SOLD_OUT
  """The answer of the mill had no field for the stock."""
  MISSING_IN_THE_ANSWER
}

"""How a customer washes the fabric."""
enum FabricWashing {
  MACHINE_WARM
  MACHINE_COLD
  BY_HAND
  DRY_CLEANING_ONLY
  """We do not know how to wash this fabric."""
  UNKNOWN
}
```

## Structural seed and operations

The 3 services run in 1 region, with a copy for tests.

- **Evening count:** the job reads the length of all rolls with 1 query and compares it with the cuts of the day.
- **Roll labels:** when a delivery comes in, the job reads the list of the new rolls, and then it asks the Fabric Service for the name of the fabric with a request of its own for each roll. A delivery has about 120 rolls.

## Explicitly deferred decisions

- A second store. We look at it again when more than 300 orders a day are cut.

## Open questions

- Do the mills accept an order on a Sunday? The buyer of the shop asks them before the start.
