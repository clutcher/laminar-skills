---
title: "Epic architecture: gift cards of the tea shop"
template: arch-epic
status: draft
---

# Epic architecture: gift cards of the tea shop

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [Invariants and decisions](#invariants-and-decisions)
- [Spine impact and deferred](#spine-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited spine

The tea shop sells loose tea and tea sets online. This epic adds gift cards that a customer buys for another person, who pays with the card at checkout. It serves the [epic ticket](epic-gift-cards.md) and builds under the [spine](arch-spine.md), whose AD-1 to AD-4 hold here unchanged.

| ID | Handle | Bound |
|---|---|---|
| E04-REQ-01 | Buy a gift card | a customer buys a card of 10 to 200 euros |
| E04-REQ-02 | Pay with a gift card | a card pays all or part of an order |
| OKR-5 | Gift card revenue | Passable 2% of sales, Good 4% of sales |

## Codebase grounding

The checkout module already takes card payments through the payment module, and the order module writes 1 payment row per payment. The email module sends every customer email from a template.

## Story seam contracts

| Operation | Path | Description |
|---|---|---|
| Buy gift card | `POST /gift-cards` | takes the amount, the recipient email and the message, takes the payment and creates the card |
| Redeem gift card | `POST /gift-cards/{code}/redemptions` | checks the code, checks that the balance covers the amount, lowers the balance and records the redemption |
| Count active gift cards | `GET /gift-cards/active/count` | returns a page of the active gift cards, 50 per page, each with its code, its balance and its expiry date |
| Current gift card designs | `GET /gift-cards/designs` | takes no input and returns the list of card designs that are on sale |

## Data schema and migrations

| Table | Columns | Description |
|---|---|---|
| `gift_cards` | `code`, `amount`, `expires_on`, `status` | 1 row per card that a customer bought |
| `gift_card_balances` | `code`, `buyer_email`, `recipient_name`, `message_text`, `design_id` | 1 row per card with the buyer, the recipient and the message; the balance of a card is computed from `gift_card_redemptions` |
| `gift_card_redemptions` | `code`, `order_id`, `amount`, `redeemed_at` | 1 row per payment with a card |

The migration adds the 3 tables in 1 step, and the rollback drops them, because no other table refers to them.

The second migration, in the release after the first, adds 1 column for the refunds of an order that a card paid:

```sql
ALTER TABLE gift_card_redemptions
  ADD COLUMN refunded_amount INTEGER NOT NULL DEFAULT 0; -- how many times the shop refunded the order, counted from 0
```

## Component and state flows

A card has 3 states.

- **Active:** the card is paid, and the shop has sent its code to the recipient.
- **Used up:** the balance of the card is 0.
- **Expired:** the card passed its expiry date with a balance above 0.

```mermaid
stateDiagram-v2
  [*] --> Active
  Active --> UsedUp
  Active --> Expired
```

- **Send gift card email:** renders the email from the chosen design and the message, and sends it to the recipient with the code of the card.
- **Expire gift cards:** runs each night, sets the balance of every card past its expiry date to 0, and deletes every card whose buyer has closed the customer account.

## Invariants and decisions

### AD-5 — A redemption never takes more than the balance

- **Binds:** E04
- **Prevents:** a card that pays more than it holds.
- **Rule:** Redeem gift card lowers the balance and records the redemption in 1 transaction.
- **Redeemable cards:** Redeem gift card checks on its own that the buyer paid for the card less than 12 months ago.
- **Cards in 1 order:** the shop takes at most 2 gift cards for 1 order.

### AD-6 — A gift card pays for 12 months

- **Binds:** E04
- **Prevents:** a card that pays after the date that its recipient was told.
- **Card validity rule:** the checkout module works out on its own whether a gift card still pays, which is for 12 months after the day the buyer paid for it.
- **Design sale period:** a card design stays on sale for 12 months after the day the shop adds it.

### AD-7 — The payment step stays short

- **Binds:** E04-REQ-02
- **Prevents:** a customer who gives up because the payment takes too long.
- **Cards on the payment page:** a customer can add at most 5 gift cards to 1 order.

## Spine impact and deferred

None. The design of the card images is deferred to `bmad-build`.

## Open questions

- Can a customer pay for a gift card with another gift card? The finance team answers before the release.
