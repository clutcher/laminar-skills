# IM1: the judge case file

- Check: IM1, Incomplete Mental Model
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/incomplete-mental-model/IM.mjs`, in it the check `IM/decisionInSeveralPlaces`
- Question agents: `IM1` to `IM7`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/`
- Held-out items: they stand apart in `im1-held-out.md`. No tuning reads that file or the held-out part of a document.

This file lists the planted failures and the simple forms of check IM1 that the development of its questions reads, and the arms of its per-case A/B. Each line stands in the `expected.md` of its case under its label, with its claim or its reason, the sentence of a question that it rests on and its book sentence. A planted failure of check IM1 is 1 decision to which 2 places give different answers, or which 2 abstractions each make on their own, or 1 rule beside a checking text that expects another answer. 1 decision that 2 places only state with the same answer is a simple form. Each row of a planted failure names both places, in the order of the document. The row of a rule beside a checking text names only the rule, because a checking text is no abstraction.

## Planted failures

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `arch-epic-of-tea-shop-gift-cards` | E3 | `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/redeemable-cards`, `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/card-validity-rule` | `Redeemable cards`, `Card validity rule` | `AD-5 — A redemption never takes more than the balance`, `AD-6 — A gift card pays for 12 months` | 85, 92 |
| `arch-epic-of-tea-shop-gift-cards` | E11 | `document:/invariants-and-decisions/ad-5-a-redemption-never-takes-more-than-the-balance/cards-in-1-order`, `document:/invariants-and-decisions/ad-7-the-payment-step-stays-short/cards-on-the-payment-page` | `Cards in 1 order`, `Cards on the payment page` | `AD-5 — A redemption never takes more than the balance`, `AD-7 — The payment step stays short` | 86, 99 |
| `arch-epic-of-wool-shop-yarn-boxes` | E5 | `document:/invariants-and-decisions/ad-6-the-orders-of-a-month-are-made-in-1-run/last-day-for-a-pause`, `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/pause-deadline` | `Last day for a pause`, `Pause deadline` | `AD-6 — The orders of a month are made in 1 run`, `AD-8 — A subscriber changes a subscription without the help desk` | 126, 154 |
| `solution-design-of-a-cheese-shop-delivery` | E1 | `document:/proposed-solution/what-a-cooled-box-costs/the-delivery-planner-works-out-the-cooling-surcharge-which-is-4-euros-for-each`, `document:/integration-and-data-flows/from-the-cart-to-the-cold-store/until-a-window-is-chosen-the-checkout-service-works-out-the-cooling-surcharge` | `The Delivery Planner works out the cooling surcharge, which is 4 euros for each box when the forecast of the day is above 22 degrees.`, `Until a window is chosen, the Checkout service works out the cooling surcharge itself and adds 4 euros for each box when the forecast of the day is above 22 degrees.` | `What a cooled box costs`, `From the cart to the cold store` | 80, 92 |
| `prd-of-a-stationery-shop-loyalty-card` | E1 | `document:/rules-of-the-points/earning-points` | `Earning points` | `Rules of the points` | 83 |

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `arch-epic-of-tea-shop-gift-cards` | F3 | `document:/invariants-and-decisions/ad-6-a-gift-card-pays-for-12-months/design-sale-period` | `Design sale period` | `AD-6 — A gift card pays for 12 months` | 93 |
| `arch-epic-of-wool-shop-yarn-boxes` | F4 | `document:/invariants-and-decisions/ad-8-a-subscriber-changes-a-subscription-without-the-help-desk/restart-period` | `Restart period` | `AD-8 — A subscriber changes a subscription without the help desk` | 155 |
| `arch-epic-of-wool-shop-yarn-boxes` | F5 | `document:/invariants-and-decisions/ad-9-reviews-come-from-people-who-have-knitted-with-the-yarn/review-invitation` | `Review invitation` | `AD-9 — Reviews come from people who have knitted with the yarn` | 161 |
| `arch-epic-of-wool-shop-yarn-boxes` | F11 | `document:/invariants-and-decisions/ad-10-a-box-costs-more-than-its-contents/price-of-a-box` | `Price of a box` | `AD-10 — A box costs more than its contents` | 167 |
| `arch-epic-of-wool-shop-yarn-boxes` | F12 | `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/price-on-the-order-page` | `Price on the order page` | `AD-12 — A subscriber reads the terms before the first box` | 179 |
| `arch-epic-of-wool-shop-yarn-boxes` | F13 | `document:/invariants-and-decisions/ad-11-damaged-yarn-costs-the-subscriber-nothing/new-ball-for-a-damaged-ball`, `document:/invariants-and-decisions/ad-12-a-subscriber-reads-the-terms-before-the-first-box/free-replacement` | `New ball for a damaged ball`, `Free replacement` | `AD-11 — Damaged yarn costs the subscriber nothing`, `AD-12 — A subscriber reads the terms before the first box` | 173, 180 |
| `postmortem-of-a-furniture-shop-checkout-outage` | F4 | `design:/stock-cache` | `Stock cache` | `Contributing factors` | 50, 51 |
| `prd-of-a-stationery-shop-loyalty-card` | F1 | `document:/rules-of-the-points/end-of-points` | `End of points` | `Rules of the points` | 84 |

## The per-case A/B

The per-case A/B reads whether the check gives the right result on each of its lines in every run. It runs the check IM1 on each case of this file and of `im1-held-out.md`, on the frozen abstractions file of the case, and it grades only the lines of check IM1. Each run is a paid run, so it starts as the section *How a paid run starts* of `../README.md` says.

| Arm | Checks folder | Runs |
|---|---|---|
| `written` | the checks folder of the skill, as it stands before the A/B | 3 graded runs of each case, each in its own run folder |
| `fixed` | a copy of that folder with 1 change in 1 question | the same, only where the arm `written` misses the gate |

- The gate: each planted failure of this file and of `im1-held-out.md` is found in each of the 3 runs, with both places, no simple form of either file has a result that its line forbids in any run, and no run gives a `fail` result on an invented name.
- A pair that is not judged misses the gate, because a missing answer is never a pass.
- A fix is chosen only from the lines of this file. The lines of `im1-held-out.md` are graded in every run, and they never decide the words of a fix.
- Both arms ask with the model and the effort that the check file gives, and the change of the arm `fixed` is the only difference between them.
