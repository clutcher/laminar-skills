# UP1: the held-out case file

No tuning reads this file. It lists the held-out items of check UP1 and says how they are read. Each line stands in the `held-out.md` of its case under its label. A line of check UP1 names the enclosing abstraction, because the check gives its result on the enclosing abstraction, and a planted failure also names its details.

- Check: UP1, Unnamed Part Failure
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/unnamed-part-failure/UP.mjs`, in it the check `UP/detailsAmongParts`
- Question agents: `UP1` to `UP5` and `UP20`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/`

## Planted failures

| Case | Label | Id | Name | Section | Lines | Details |
|---|---|---|---|---|---|---|
| `decision-record-of-shoe-shop-cart-prices` | H-E2 | `document:/consequences` | `Consequences` | `Decision record: hold cart prices for 15 minutes` | 36-42 | `design:/email-subject-line` |
| `solution-design-of-ceramics-shop-custom-mugs` | H-E1 | `document:/cost-and-effort/choice-of-the-second-kiln` | `Choice of the second kiln` | `Cost and effort` | 148 | `document:/cost-and-effort/choice-of-the-second-kiln/rent-of-the-back-room`, `document:/cost-and-effort/choice-of-the-second-kiln/wage-of-the-kiln-operator`, `document:/cost-and-effort/choice-of-the-second-kiln/gas-bill` |
| `solution-design-of-instrument-shop-rentals` | H-E1 | `document:/work-at-the-counter/handover-of-a-cello` | `Handover of a cello` | `Handover of a cello` | 207-216 | `design:/turn-the-pegs`, `design:/look-along-the-neck`, `design:/play-a-scale` |
| `solution-design-of-instrument-shop-rentals` | H-E2 | `document:/insurance/insurance-claim` | `Insurance claim` | `Insurance claim` | 231-243 | `design:/account-holder`, `design:/iban`, `design:/bic` |
| `solution-design-of-instrument-shop-rentals` | H-E3 | `design:/before-the-visit` | `Before the visit` | `School visits` | 260 | `design:/before-the-visit/find-the-phone-number`, `design:/before-the-visit/call-the-secretary`, `design:/before-the-visit/note-the-day` |
| `arch-epic-of-wool-shop-yarn-boxes` | H-E1 | `document:/story-seam-contracts/subscription-service` | `Subscription service` | `Story seam contracts` | 51-57 | `design:/subscriptions-table`, `design:/subscriber-cache` |

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `decision-record-of-shoe-shop-cart-prices` | H-F3 | `document:/confirmation` | `Confirmation` | `Decision record: hold cart prices for 15 minutes` | 44-47 |
| `solution-design-of-ceramics-shop-custom-mugs` | H-F1 | `document:/operational-and-security-posture/storage-of-the-sketches` | `Storage of the sketches` | `Operational and security posture` | 123-127 |
| `solution-design-of-ceramics-shop-custom-mugs` | H-F2 | `document:/operational-and-security-posture/log-of-the-export` | `Log of the export` | `Operational and security posture` | 129-133 |
| `solution-design-of-instrument-shop-rentals` | H-F1 | `document:/work-at-the-counter/tuning-of-a-violin` | `Tuning of a violin` | `Tuning of a violin` | 218-225 |
| `solution-design-of-instrument-shop-rentals` | H-F2 | `document:/insurance/bank-account-of-the-insurer` | `Bank account of the insurer` | `Bank account of the insurer` | 245-254 |
| `solution-design-of-instrument-shop-rentals` | H-F3 | `document:/rental-room` | `Rental room` | `Rental room` | 271-279 |
| `arch-epic-of-wool-shop-yarn-boxes` | H-F1 | `document:/story-seam-contracts/prepayment` | `Prepayment` | `Story seam contracts` | 59-65 |
| `arch-epic-of-wool-shop-yarn-boxes` | H-F2 | `document:/data-schema-and-migrations/yarn-record` | `Yarn record` | `Data schema and migrations` | 71-78 |

## The held-out read

The held-out read shows whether the check holds on items that no tuning of its question files read. It grades the held-out items in the runs of the per-case A/B of `up1.md`, on the frozen abstractions file of each case above, and it starts no run of its own.

- The check holds where each planted failure above is found in each of the 3 runs, with its details, and each simple form above has no `fail` result in any run.
- No question file quotes an item of this file, and no fix of a question file is chosen from it.
- Where the check does not hold after 1 fix, a larger model is tried only by the key `model` of a step in a copy of the checks folder, and it is measured as an arm of its own.
