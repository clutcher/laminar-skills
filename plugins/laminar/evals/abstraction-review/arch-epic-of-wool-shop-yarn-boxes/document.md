---
title: "Epic architecture: yarn boxes of the wool shop"
template: arch-epic
status: draft
---

# Epic architecture: yarn boxes of the wool shop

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

The wool shop sells yarn, needles and patterns online. This epic adds a yarn box that a subscriber gets every month. It serves the [epic ticket](epic-yarn-boxes.md) and builds under the [spine](arch-spine.md), whose AD-1 to AD-5 hold here unchanged.

| ID | Handle | Bound |
|---|---|---|
| E07-REQ-01 | Subscribe to the yarn box | a customer starts, pauses and ends a subscription alone |
| E07-REQ-02 | Pay ahead | a customer can pay 12 boxes at once |
| OKR-4 | Subscribers | Passable 400, Good 900 after 6 months |

## Codebase grounding

The shop is 1 application in TypeScript. The epic changes the first of these 2 folders, and leaves the second as it is.

### `src/checkout/`

- `CheckoutController`: receives the requests of the checkout page and returns the next page.
- `CheckoutService`: turns a cart into an order and asks for the payment.
- `CouponRepository`: reads and writes the coupons in the database.
- `DeliverySlotRepository`: reads and writes the delivery slots in the database.

### `src/reviews/`

- `ReviewController`: receives the requests of the review form and of the review list.
- `ReviewService`: accepts a review from a customer who bought the yarn, and hides a review that a moderator refused.
- `ReviewRepository`: reads and writes the reviews in the database.

## Story seam contracts

The 4 stories of the epic meet in 1 new service and in the payment ahead.

### Subscription service

- **Start subscription:** takes the customer, the box and the first month, and returns the new subscription.
- **Pause subscription:** stops the boxes until the customer starts them again.
- **End subscription:** stops the boxes for good after the month that is already paid.
- **Subscriptions table:** 1 row for each subscription, with its customer, its state and its next month.
- **Subscriber cache:** keeps the subscriptions of the signed-in customers in memory for 10 minutes.

### Prepayment

A customer can pay 12 boxes at once and gets 1 of them free.

- **Amount:** the price of 11 boxes on the day of the order.
- **Payment deadline:** the day by which the amount must be on the account of the shop.
- **Bank reference:** the text that the customer writes on the transfer.

## Data schema and migrations

The migration adds 1 table and changes no other, so the rollback drops that table. The colours and the fibres come from the product data that exists today.

### Yarn record

| Column | Description |
|---|---|
| `fibre` | what the yarn is made of, such as merino or cotton |
| `colour` | the name of the colour, as the dye house gives it |
| `thickness` | 1 of the 6 classes from lace to bulky |
| `washing_temperature` | the highest temperature that the yarn survives |

## Component and state flows

On the 1st of each month the shop makes 1 order for each active subscription. The packers fill the boxes from the 3rd to the 6th, and the drivers take them on the 7th.

### Box of the month

What a subscriber finds in the box:

- **Yarn:** 3 balls in the colours of the month.
- **Pattern:** the printed instructions for 1 scarf, hat or pair of socks.
- **Needles:** 1 pair in the size that the pattern asks for.
- **Booklet page count:** how many pages the booklet with the story of the farm has, 12 in the first year.

### Yarn page

The page of each yarn gets a button that starts a subscription with that yarn.

- **Gallery:** the photos of the yarn and of finished pieces.
- **Thumbnail size:** the width of a small photo, 160 pixels on a phone and 240 on a desktop.
- **Zoom level:** how far a visitor can enlarge a photo, up to 6 times, so that the twist of the thread is visible.
- **Description:** the text of the buyer on how the yarn feels and what it is good for.
- **Subscribe button:** opens the form of the yarn box with this yarn already chosen.

### Delivery of a box

- **Delivery week:** the week of the month in which the subscriber wants the box.
- **Drop-off place:** where the driver leaves the box when nobody opens the door.
- **Standard van:** brings the box in 2 to 3 working days.
- **Cargo bike:** brings the box on the same day, inside the city.
- **Night courier:** brings the box before 8 in the morning of the next day.

### Gift wrapping

A subscriber can send the first box to a friend, and the packers then wrap it.

- **Paper colour:** white, red or dark green.
- **Tag shape:** a round, square or heart-shaped tag for the name of the friend.
- **Bow shape:** a flat bow or a rosette.

## Invariants and decisions

### AD-6 — The orders of a month are made in 1 run

- **Binds:** E07
- **Prevents:** 2 boxes for 1 subscriber in 1 month.
- **Rule:** The monthly run makes at most 1 order for each subscription.
- **Last day for a pause:** a pause stops the box of the next month only when the subscriber asks for it by the 25th.

### AD-7 — Yarn for the boxes comes from 1 spinning mill

#### Context

A box needs the same yarn in 3 colours for every subscriber, and the shop has never bought more than 300 balls of 1 yarn at once.

#### Options

We asked a mill in the region, a wholesaler, and a group of 5 farms that spin by hand.

#### Decision

The mill in the region spins the yarn of all boxes in the first year.

#### Costs

The mill asks for 3.10 euros a ball from 1,000 balls on, and for a payment 30 days after the delivery.

#### Risks

The mill has 1 dyeing machine. When it stands still, the boxes of a month are late.

### AD-8 — A subscriber changes a subscription without the help desk

- **Binds:** E07-REQ-01
- **Prevents:** calls to the help desk for every small change.
- **Pause deadline:** a subscriber can pause the box of the next month until the 28th.
- **Restart period:** a subscriber who ended the subscription can start it again without a new form for 60 days.

### AD-9 — Reviews come from people who have knitted with the yarn

- **Binds:** E07
- **Prevents:** reviews of a yarn that nobody has tried.
- **Review invitation:** the shop asks a subscriber for a review 60 days after the delivery of the box.

### AD-10 — A box costs more than its contents

- **Binds:** E07-REQ-01
- **Prevents:** a box that the shop sells at a loss.
- **Price of a box:** the Price service works out the price of a box, which is the cost of its yarn and its needles plus 6 euros.

### AD-11 — Damaged yarn costs the subscriber nothing

- **Binds:** E07
- **Prevents:** a subscriber who pays for yarn that nobody can knit with.
- **New ball for a damaged ball:** a subscriber gets a new ball for a damaged ball, free of charge, until 14 days after the delivery.

### AD-12 — A subscriber reads the terms before the first box

- **Binds:** E07-REQ-01
- **Prevents:** a subscriber who learns a term only after the payment.
- **Price on the order page:** the order page shows the price of a box, which is the cost of its yarn and its needles plus 6 euros.
- **Free replacement:** a damaged ball is replaced free of charge until 14 days after the delivery.

## Spine impact and deferred

None. The design of the printed box is deferred to `bmad-build`.

## Open questions

- Can a subscriber swap 1 colour of a box? The buyer answers before the first story starts.
