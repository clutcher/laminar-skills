# UP1: the judge case file

- Check: UP1, Unnamed Part Failure
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/unnamed-part-failure/UP.mjs`, in it the check `UP/detailsAmongParts`
- Question agents: `UP1` to `UP5` and `UP20`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/`
- Held-out items: they stand apart in `up1-held-out.md`. No tuning reads that file or the held-out part of a document.

This file lists the planted failures and the simple forms of check UP1 that the development of its questions reads, and the arms of its per-case A/B. Each line stands in the `expected.md` of its case under its label, with its claim or its reason, the sentence of a question that it rests on and its book sentence. A line of check UP1 names the enclosing abstraction, because the check gives its result on the enclosing abstraction, and a planted failure also names its details.

## Planted failures

| Case | Label | Id | Name | Section | Lines | Details |
|---|---|---|---|---|---|---|
| `security-review-of-cosmetics-shop-accounts` | E3 | `document:/architecture-and-data-flows` | `Architecture and data flows` | `Security review: customer accounts of the cosmetics shop` | 22-37 | `design:/reset-email-button-colour` |
| `agent-readiness-of-a-flower-shop-backend` | E3 | `document:/modularity-and-context-fit/src-common` | `src/common/` | `Modularity and context fit` | 58-65 | `design:/src-common-florist-holidays-ts`, `design:/src-common-card-message-ts`, `design:/src-common-invoice-pdf-ts`, `design:/src-common-order-table-ts` |
| `arch-spine-of-a-garden-shop` | E3 | `document:/design-paradigm-and-boundaries` | `Design paradigm and boundaries` | `Architecture spine: the online garden shop` | 32-48 | `document:/design-paradigm-and-boundaries/nightly-stock-count-job` |
| `solution-design-of-outdoor-shop-recommendations` | E12 | `document:/proposed-solution` | `Proposed solution` | `Solution design: product recommendations of the outdoor gear shop` | 37-55 | `design:/get-recommendations`, `design:/get-fallback-products` |
| `solution-design-of-ceramics-shop-custom-mugs` | E1 | `document:/proposed-solution/custom-order` | `Custom order` | `Proposed solution` | 52-61 | `design:/payment-deadline`, `design:/bank-reference` |
| `solution-design-of-ceramics-shop-custom-mugs` | E2 | `document:/proposed-solution/packing-an-order` | `Packing an order` | `Proposed solution` | 71-80 | `design:/paper-colour`, `design:/tag-shape`, `design:/bow-shape` |
| `solution-design-of-ceramics-shop-custom-mugs` | E3 | `document:/integration-and-data-flows/export-to-the-kiln-planner` | `Export to the kiln planner` | `Integration and data flows` | 110-117 | `design:/log-file-age` |
| `solution-design-of-instrument-shop-rentals` | E1 | `document:/proposed-solution/what-the-customer-pays/rental-contract` | `Rental contract` | `What the customer pays` | 51-58 | `document:/proposed-solution/what-the-customer-pays/rental-contract/price-rule`, `design:/weekly-price`, `design:/school-year-price` |
| `solution-design-of-instrument-shop-rentals` | E2 | `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | `Reminder before the return day` | `Return of an instrument` | 72-79 | `design:/email-reminder`, `design:/text-message`, `design:/letter` |
| `solution-design-of-instrument-shop-rentals` | E3 | `document:/proposed-solution/data-records/rental` | `Rental` | `Data records` | 85-93 | `design:/birthday-of-the-customer` |
| `solution-design-of-instrument-shop-rentals` | E4 | `document:/operational-and-security-posture/personal-data/teacher` | `Teacher` | `Personal data` | 153-163 | `design:/street~2`, `design:/postal-code~2`, `design:/city~2` |
| `solution-design-of-instrument-shop-rentals` | E5 | `document:/operational-and-security-posture/shop-day` | `Shop day` | `Operational and security posture` | 165-174 | `design:/evening-tasks` |
| `solution-design-of-instrument-shop-rentals` | E6 | `document:/operational-and-security-posture/monthly-report` | `Monthly report` | `Operational and security posture` | 176-184 | `design:/rentals-page`, `design:/repairs-page`, `design:/returns-page` |
| `solution-design-of-instrument-shop-rentals` | E7 | `document:/refunds` | `Refunds` | `Solution design: rentals of the instrument shop` | 281-286 | `design:/refund-fee` |
| `arch-epic-of-wool-shop-yarn-boxes` | E1 | `document:/codebase-grounding/src-checkout` | `src/checkout/` | `Codebase grounding` | 34-39 | `design:/couponrepository`, `design:/deliveryslotrepository` |
| `arch-epic-of-wool-shop-yarn-boxes` | E2 | `document:/component-and-state-flows/box-of-the-month` | `Box of the month` | `Component and state flows` | 84-91 | `design:/booklet-page-count` |
| `arch-epic-of-wool-shop-yarn-boxes` | E3 | `document:/component-and-state-flows/yarn-page` | `Yarn page` | `Component and state flows` | 93-101 | `design:/thumbnail-size`, `design:/zoom-level` |
| `arch-epic-of-wool-shop-yarn-boxes` | E4 | `document:/component-and-state-flows/delivery-of-a-box` | `Delivery of a box` | `Component and state flows` | 103-109 | `design:/standard-van`, `design:/cargo-bike`, `design:/night-courier` |
| `prd-of-a-stationery-shop-loyalty-card` | E2 | `design:/welcome-letter` | `Welcome letter` | `What we build` | 70 | `design:/welcome-letter/window-position`, `design:/welcome-letter/postage` |

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `security-review-of-cosmetics-shop-accounts` | F3 | `document:/findings` | `Findings` | `Security review: customer accounts of the cosmetics shop` | 45 |
| `agent-readiness-of-a-flower-shop-backend` | F5 | `document:/modularity-and-context-fit/src-orders` | `src/orders/` | `Modularity and context fit` | 75-79 |
| `agent-readiness-of-a-flower-shop-backend` | F6 | `document:/modularity-and-context-fit/src-db` | `src/db/` | `Modularity and context fit` | 81-85 |
| `solution-design-of-ceramics-shop-custom-mugs` | F1 | `document:/proposed-solution/mug` | `Mug` | `Proposed solution` | 41-50 |
| `solution-design-of-ceramics-shop-custom-mugs` | F2 | `document:/proposed-solution/care-booklet` | `Care booklet` | `Proposed solution` | 63-69 |
| `solution-design-of-ceramics-shop-custom-mugs` | F3 | `document:/proposed-solution/delivery-methods` | `Delivery methods` | `Proposed solution` | 82-88 |
| `solution-design-of-ceramics-shop-custom-mugs` | F4 | `document:/proposed-solution/gallery` | `Gallery` | `Proposed solution` | 90-96 |
| `solution-design-of-ceramics-shop-custom-mugs` | F5 | `document:/integration-and-data-flows/order-events` | `Order events` | `Integration and data flows` | 102-108 |
| `solution-design-of-instrument-shop-rentals` | F1 | `document:/` | `Solution design: rentals of the instrument shop` | `Solution design: rentals of the instrument shop` | 7 |
| `solution-design-of-instrument-shop-rentals` | F2 | `document:/integration-and-data-flows/payment` | `Payment` | `Integration and data flows` | 103-111 |
| `solution-design-of-instrument-shop-rentals` | F3 | `document:/integration-and-data-flows/repair-order` | `Repair order` | `Integration and data flows` | 113-122 |
| `solution-design-of-instrument-shop-rentals` | F4 | `document:/integration-and-data-flows/reply-of-the-courier` | `Reply of the courier` | `Integration and data flows` | 124-133 |
| `solution-design-of-instrument-shop-rentals` | F5 | `document:/operational-and-security-posture/personal-data/customer` | `Customer` | `Personal data` | 143-151 |
| `solution-design-of-instrument-shop-rentals` | F6 | `document:/technical-design/components` | `Components` | `Technical design` | 292-299 |
| `solution-design-of-instrument-shop-rentals` | F7 | `document:/technical-design/data-model` | `Data model` | `Technical design` | 301-307 |
| `arch-epic-of-wool-shop-yarn-boxes` | F1 | `document:/codebase-grounding/src-reviews` | `src/reviews/` | `Codebase grounding` | 41-45 |
| `arch-epic-of-wool-shop-yarn-boxes` | F2 | `document:/component-and-state-flows/gift-wrapping` | `Gift wrapping` | `Component and state flows` | 111-117 |
| `arch-epic-of-wool-shop-yarn-boxes` | F3 | `document:/invariants-and-decisions/ad-7-yarn-for-the-boxes-comes-from-1-spinning-mill` | `AD-7 — Yarn for the boxes comes from 1 spinning mill` | `Invariants and decisions` | 128 |
| `solution-design-of-a-cheese-shop-delivery` | F1 | `document:/schemas-and-diagrams` | `Schemas and diagrams` | `Solution design: cooled home delivery of the cheese shop` | 130-158 |
| `solution-design-of-a-cheese-shop-delivery` | F4 | `design:/deliveryslot` | `DeliverySlot` | `Windows in the API` | 188-196 |

## The per-case A/B

The per-case A/B reads whether the check gives the right result on each of its lines in every run. It runs the check UP1 on each case of this file and of `up1-held-out.md`, on the frozen abstractions file of the case, and it grades only the lines of check UP1. Each run is a paid run, so it starts as the section *How a paid run starts* of `../README.md` says.

| Arm | Checks folder | Runs |
|---|---|---|
| `written` | the checks folder of the skill, as it stands before the A/B | 3 graded runs of each case, each in its own run folder |
| `fixed` | a copy of that folder with 1 change in 1 question | the same, only where the arm `written` misses the gate |

- The gate: each planted failure of this file and of `up1-held-out.md` is found in each of the 3 runs, with its details, each simple form of either file has no `fail` result in any run, and no run gives a `fail` result on an invented name.
- A pair that is not judged misses the gate, because a missing answer is never a pass.
- A fix is chosen only from the lines of this file. The lines of `up1-held-out.md` are graded in every run, and they never decide the words of a fix. A line of the simple forms decides a fix only after the maintainer has given its verdict again on the finding.
- Both arms ask with the model and the effort that the check file gives, and the change of the arm `fixed` is the only difference between them.
