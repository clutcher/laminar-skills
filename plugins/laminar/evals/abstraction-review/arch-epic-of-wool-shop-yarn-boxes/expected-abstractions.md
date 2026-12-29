# arch-epic-of-wool-shop-yarn-boxes

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Epic architecture: yarn boxes of the wool shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/context-and-inherited-spine` | Context and inherited spine | 20-28 | `document:/` | |
| `document:/codebase-grounding` | Codebase grounding | 30-32 | `document:/` | |
| `document:/codebase-grounding/src-checkout` | src/checkout/ | 34-39 | `document:/codebase-grounding` | |
| `document:/codebase-grounding/src-reviews` | src/reviews/ | 41-45 | `document:/codebase-grounding` | |
| `document:/story-seam-contracts` | Story seam contracts | 47-49 | `document:/` | |
| `document:/story-seam-contracts/subscription-service` | Subscription service | 51-57 | `document:/story-seam-contracts` | |
| `document:/story-seam-contracts/prepayment` | Prepayment | 59-65 | `document:/story-seam-contracts` | |
| `document:/data-schema-and-migrations` | Data schema and migrations | 67-69 | `document:/` | |
| `document:/data-schema-and-migrations/yarn-record` | Yarn record | 71-78 | `document:/data-schema-and-migrations` | |
| `document:/component-and-state-flows` | Component and state flows | 80-82 | `document:/` | |
| `document:/component-and-state-flows/box-of-the-month` | Box of the month | 84-91 | `document:/component-and-state-flows` | |
| `document:/component-and-state-flows/yarn-page` | Yarn page | 93-101 | `document:/component-and-state-flows` | |
| `document:/component-and-state-flows/delivery-of-a-box` | Delivery of a box | 103-109 | `document:/component-and-state-flows` | |
| `document:/component-and-state-flows/gift-wrapping` | Gift wrapping | 111-117 | `document:/component-and-state-flows` | |
| `document:/invariants-and-decisions` | Invariants and decisions | 119 | `document:/` | |
| `document:/invariants-and-decisions/ad-6-the-orders-of-a-month-are-made-in-1-run` | AD-6 — The orders of a month are made in 1 run | 121-126 | `document:/invariants-and-decisions` | The monthly run makes at most 1 order for each subscription. |
| `document:/invariants-and-decisions/ad-6-the-orders-of-a-month-are-made-in-1-run/last-day-for-a-pause` | Last day for a pause | 126 | `document:/invariants-and-decisions/ad-6-the-orders-of-a-month-are-made-in-1-run` | a pause stops the box of the next month only when the subscriber asks for it by the 25th. |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | AD-7 — Yarn for the boxes comes from 1 spinning mill | 128 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill/context` | Context | 130-132 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill/options` | Options | 134-136 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill/decision` | Decision | 138-140 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill/costs` | Costs | 142-144 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | |
| `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill/risks` | Risks | 146-148 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | |
| `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk` | AD-8 — A subscriber changes a subscription without the help desk | 150-155 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/pause-deadline` | Pause deadline | 154 | `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk` | a subscriber can pause the box of the next month until the 28th. |
| `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/restart-period` | Restart period | 155 | `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk` | a subscriber who ended the subscription can start it again without a new form for 60 days. |
| `document:/invariants-and-decisions/ad-9-reviews-come-from-people-who-have-knitted-with-the-yarn` | AD-9 — Reviews come from people who have knitted with the yarn | 157-161 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-9-reviews-come-from-people-who-have-knitted-with-the-yarn/review-invitation` | Review invitation | 161 | `document:/invariants-and-decisions/ad-9-reviews-come-from-people-who-have-knitted-with-the-yarn` | the shop asks a subscriber for a review 60 days after the delivery of the box. |
| `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents` | AD-10 — A box costs more than its contents | 163-167 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents/price-of-a-box` | Price of a box | 167 | `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents` | the Price service works out the price of a box, which is the cost of its yarn and its needles plus 6 euros. |
| `document:/invariants-and-decisions/ad-11-damaged-yarn-costs-the-subscriber-nothing` | AD-11 — Damaged yarn costs the subscriber nothing | 169-173 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-11-damaged-yarn-costs-the-subscriber-nothing/new-ball-for-a-damaged-ball` | New ball for a damaged ball | 173 | `document:/invariants-and-decisions/ad-11-damaged-yarn-costs-the-subscriber-nothing` | a subscriber gets a new ball for a damaged ball, free of charge, until 14 days after the delivery. |
| `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box` | AD-12 — A subscriber reads the terms before the first box | 175-180 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/price-on-the-order-page` | Price on the order page | 179 | `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box` | the order page shows the price of a box, which is the cost of its yarn and its needles plus 6 euros. |
| `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/free-replacement` | Free replacement | 180 | `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box` | a damaged ball is replaced free of charge until 14 days after the delivery. |
| `document:/spine-impact-and-deferred` | Spine impact and deferred | 182-184 | `document:/` | |
| `document:/open-questions` | Open questions | 186-188 | `document:/` | |
| `design:/subscribe-to-the-yarn-box` | Subscribe to the yarn box | 26 | `document:/context-and-inherited-spine` | |
| `design:/pay-ahead` | Pay ahead | 27 | `document:/context-and-inherited-spine` | |
| `design:/subscribers` | Subscribers | 28 | `document:/context-and-inherited-spine` | |
| `design:/checkoutcontroller` | CheckoutController | 36 | `document:/codebase-grounding/src-checkout` | |
| `design:/checkoutservice` | CheckoutService | 37 | `document:/codebase-grounding/src-checkout` | |
| `design:/couponrepository` | CouponRepository | 38 | `document:/codebase-grounding/src-checkout` | |
| `design:/deliveryslotrepository` | DeliverySlotRepository | 39 | `document:/codebase-grounding/src-checkout` | |
| `design:/reviewcontroller` | ReviewController | 43 | `document:/codebase-grounding/src-reviews` | |
| `design:/reviewservice` | ReviewService | 44 | `document:/codebase-grounding/src-reviews` | |
| `design:/reviewrepository` | ReviewRepository | 45 | `document:/codebase-grounding/src-reviews` | |
| `design:/start-subscription` | Start subscription | 53 | `document:/story-seam-contracts/subscription-service` | |
| `design:/pause-subscription` | Pause subscription | 54 | `document:/story-seam-contracts/subscription-service` | |
| `design:/end-subscription` | End subscription | 55 | `document:/story-seam-contracts/subscription-service` | |
| `design:/subscriptions-table` | Subscriptions table | 56 | `document:/story-seam-contracts/subscription-service` | |
| `design:/subscriber-cache` | Subscriber cache | 57 | `document:/story-seam-contracts/subscription-service` | |
| `design:/amount` | Amount | 63 | `document:/story-seam-contracts/prepayment` | |
| `design:/payment-deadline` | Payment deadline | 64 | `document:/story-seam-contracts/prepayment` | |
| `design:/bank-reference` | Bank reference | 65 | `document:/story-seam-contracts/prepayment` | |
| `design:/fibre` | fibre | 75 | `document:/data-schema-and-migrations/yarn-record` | |
| `design:/colour` | colour | 76 | `document:/data-schema-and-migrations/yarn-record` | |
| `design:/thickness` | thickness | 77 | `document:/data-schema-and-migrations/yarn-record` | |
| `design:/washing-temperature` | washing_temperature | 78 | `document:/data-schema-and-migrations/yarn-record` | |
| `design:/yarn` | Yarn | 88 | `document:/component-and-state-flows/box-of-the-month` | |
| `design:/pattern` | Pattern | 89 | `document:/component-and-state-flows/box-of-the-month` | |
| `design:/needles` | Needles | 90 | `document:/component-and-state-flows/box-of-the-month` | |
| `design:/booklet-page-count` | Booklet page count | 91 | `document:/component-and-state-flows/box-of-the-month` | |
| `design:/gallery` | Gallery | 97 | `document:/component-and-state-flows/yarn-page` | |
| `design:/thumbnail-size` | Thumbnail size | 98 | `document:/component-and-state-flows/yarn-page` | |
| `design:/zoom-level` | Zoom level | 99 | `document:/component-and-state-flows/yarn-page` | |
| `design:/description` | Description | 100 | `document:/component-and-state-flows/yarn-page` | |
| `design:/subscribe-button` | Subscribe button | 101 | `document:/component-and-state-flows/yarn-page` | |
| `design:/delivery-week` | Delivery week | 105 | `document:/component-and-state-flows/delivery-of-a-box` | |
| `design:/drop-off-place` | Drop-off place | 106 | `document:/component-and-state-flows/delivery-of-a-box` | |
| `design:/standard-van` | Standard van | 107 | `document:/component-and-state-flows/delivery-of-a-box` | |
| `design:/cargo-bike` | Cargo bike | 108 | `document:/component-and-state-flows/delivery-of-a-box` | |
| `design:/night-courier` | Night courier | 109 | `document:/component-and-state-flows/delivery-of-a-box` | |
| `design:/paper-colour` | Paper colour | 115 | `document:/component-and-state-flows/gift-wrapping` | |
| `design:/tag-shape` | Tag shape | 116 | `document:/component-and-state-flows/gift-wrapping` | |
| `design:/bow-shape` | Bow shape | 117 | `document:/component-and-state-flows/gift-wrapping` | |
| `design:/price-service` | Price service | 167 | `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents` | |
| `design:/order-page` | order page | 179 | `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
