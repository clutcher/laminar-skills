# arch-epic-of-tea-shop-gift-cards

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Epic architecture: gift cards of the tea shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-18 | `document:/` | |
| `document:/context-and-inherited-spine` | Context and inherited spine | 20-28 | `document:/` | |
| `document:/codebase-grounding` | Codebase grounding | 30-32 | `document:/` | |
| `document:/story-seam-contracts` | Story seam contracts | 34-41 | `document:/` | |
| `document:/data-schema-and-migrations` | Data schema and migrations | 43-58 | `document:/` | |
| `document:/component-and-state-flows` | Component and state flows | 60-76 | `document:/` | |
| `document:/invariants-and-decisions` | Invariants and decisions | 78 | `document:/` | |
| `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance` | AD-5 — A redemption never takes more than the balance | 80-86 | `document:/invariants-and-decisions` | Redeem gift card lowers the balance and records the redemption in 1 transaction. |
| `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/redeemable-cards` | Redeemable cards | 85 | `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance` | Redeem gift card checks on its own that the buyer paid for the card less than 12 months ago. |
| `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/cards-in-1-order` | Cards in 1 order | 86 | `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance` | the shop takes at most 2 gift cards for 1 order. |
| `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months` | AD-6 — A gift card pays for 12 months | 88-93 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/card-validity-rule` | Card validity rule | 92 | `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months` | the checkout module works out on its own whether a gift card still pays, which is for 12 months after the day the buyer paid for it. |
| `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/design-sale-period` | Design sale period | 93 | `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months` | a card design stays on sale for 12 months after the day the shop adds it. |
| `document:/invariants-and-decisions/ad-7-the-payment-step-stays-short` | AD-7 — The payment step stays short | 95-99 | `document:/invariants-and-decisions` | |
| `document:/invariants-and-decisions/ad-7-the-payment-step-stays-short/cards-on-the-payment-page` | Cards on the payment page | 99 | `document:/invariants-and-decisions/ad-7-the-payment-step-stays-short` | a customer can add at most 5 gift cards to 1 order. |
| `document:/spine-impact-and-deferred` | Spine impact and deferred | 101-103 | `document:/` | |
| `document:/open-questions` | Open questions | 105-107 | `document:/` | |
| `design:/buy-a-gift-card` | Buy a gift card | 26 | `document:/context-and-inherited-spine` | |
| `design:/pay-with-a-gift-card` | Pay with a gift card | 27 | `document:/context-and-inherited-spine` | |
| `design:/gift-card-revenue` | Gift card revenue | 28 | `document:/context-and-inherited-spine` | |
| `design:/checkout-module` | checkout module | 32 | `document:/codebase-grounding` | |
| `design:/gift-cards/code` | code | 47 | `design:/gift-cards` | |
| `design:/gift-cards/amount` | amount | 47 | `design:/gift-cards` | |
| `design:/gift-cards/expires-on` | expires_on | 47 | `design:/gift-cards` | |
| `design:/gift-cards/status` | status | 47 | `design:/gift-cards` | |
| `design:/gift-card-balances/code` | code | 48 | `design:/gift-card-balances` | |
| `design:/gift-card-balances/buyer-email` | buyer_email | 48 | `design:/gift-card-balances` | |
| `design:/gift-card-balances/recipient-name` | recipient_name | 48 | `design:/gift-card-balances` | |
| `design:/gift-card-balances/message-text` | message_text | 48 | `design:/gift-card-balances` | |
| `design:/gift-card-balances/design-id` | design_id | 48 | `design:/gift-card-balances` | |
| `design:/gift-card-redemptions/code` | code | 49 | `design:/gift-card-redemptions` | |
| `design:/gift-card-redemptions/order-id` | order_id | 49 | `design:/gift-card-redemptions` | |
| `design:/gift-card-redemptions/amount` | amount | 49 | `design:/gift-card-redemptions` | |
| `design:/gift-card-redemptions/redeemed-at` | redeemed_at | 49 | `design:/gift-card-redemptions` | |
| `design:/payment-module` | payment module | 32 | `document:/codebase-grounding` | |
| `design:/order-module` | order module | 32 | `document:/codebase-grounding` | |
| `design:/email-module` | email module | 32 | `document:/codebase-grounding` | |
| `design:/buy-gift-card` | Buy gift card | 38 | `document:/story-seam-contracts` | |
| `design:/redeem-gift-card` | Redeem gift card | 39 | `document:/story-seam-contracts` | |
| `design:/count-active-gift-cards` | Count active gift cards | 40 | `document:/story-seam-contracts` | |
| `design:/current-gift-card-designs` | Current gift card designs | 41 | `document:/story-seam-contracts` | |
| `design:/gift-cards` | gift_cards | 47 | `document:/data-schema-and-migrations` | |
| `design:/gift-card-balances` | gift_card_balances | 48 | `document:/data-schema-and-migrations` | |
| `design:/gift-card-redemptions` | gift_card_redemptions | 49, 56-57 | `document:/data-schema-and-migrations` | |
| `design:/gift-card-redemptions/refunded-amount` | refunded_amount | 57 | `design:/gift-card-redemptions` | |
| `design:/active` | Active | 64 | `document:/component-and-state-flows` | |
| `design:/used-up` | Used up | 65 | `document:/component-and-state-flows` | |
| `design:/expired` | Expired | 66 | `document:/component-and-state-flows` | |
| `design:/send-gift-card-email` | Send gift card email | 75 | `document:/component-and-state-flows` | |
| `design:/expire-gift-cards` | Expire gift cards | 76 | `document:/component-and-state-flows` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `design:/checkout-module` | `design:/payment-module` | 32 | The checkout module already takes card payments through the payment module |
| reads | `design:/gift-card-balances` | `design:/gift-card-redemptions` | 48 | the balance of a card is computed from gift_card_redemptions |
