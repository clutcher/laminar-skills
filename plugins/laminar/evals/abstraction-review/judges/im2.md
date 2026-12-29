# IM2: the judge case file

- Check: IM2, Incomplete Mental Model
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/incomplete-mental-model/IM.mjs`, in it the check `IM/changeInSeveralPlaces`
- Question agents: `IM8` to `IM12`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/`
- Held-out items: they stand apart in `im2-held-out.md`. No tuning reads that file or the held-out part of a document.

This file lists the planted failures, the questions to the writer and the simple forms of check IM2 that the development of its questions reads, and the arms of its per-case A/B. Each line stands in the `expected.md` of its case under its label, with its claim or its reason, the sentence of a question that it rests on and its book sentence.

## Planted failures

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `solution-design-of-outdoor-shop-recommendations` | E3 | `design:/similar-products-index` | `Similar products index` | `Proposed solution` | 42 |
| `solution-design-of-a-cheese-shop-delivery` | E2 | `design:/order-and-delivery-platform/stock-service/cheese-stock` | `cheese_stock` | `Services` | 64, 94, 165-172 |
| `solution-design-of-a-cheese-shop-delivery` | E5 | `design:/order-and-delivery-platform/courier-service/drivers` | `drivers` | `Services` | 65, 122 |

## Questions to the writer

The line of each row holds `- Result: to consider`, so only a question to the writer meets it, and a `fail` result does not.

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `solution-design-of-outdoor-shop-recommendations` | E11 | `design:/bestseller-score` | `Bestseller score` | `Integration and data flows` | 59 |
| `solution-design-of-a-cheese-shop-delivery` | E3 | `design:/tour-stops` | `tour_stops` | `Tours of the next day` | 114, 174-180 |
| `prd-of-a-stationery-shop-loyalty-card` | E3 | `design:/point-balance` | `point balance` | `From the till to the card` | 105 |

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `solution-design-of-outdoor-shop-recommendations` | F3 | `design:/catalog-service` | `Catalog service` | `Proposed solution` | 44 |
| `solution-design-of-outdoor-shop-recommendations` | F11 | `design:/discount-service` | `Discount service` | `Operational and security posture` | 63 |
| `solution-design-of-a-cheese-shop-delivery` | F2 | `design:/order-and-delivery-platform/delivery-planner/slot-calendar` | `slot_calendar` | `Services` | 63, 74 |

## The per-case A/B

The per-case A/B reads whether the check gives the right result on each of its lines in every run. It runs the check IM2 on each case of this file and of `im2-held-out.md`, on the frozen abstractions file of the case, and it grades only the lines of check IM2. Each run is a paid run, so it starts as the section *How a paid run starts* of `../README.md` says.

| Arm | Checks folder | Runs |
|---|---|---|
| `written` | the checks folder of the skill, as it stands before the A/B | 3 graded runs of each case, each in its own run folder |
| `fixed` | a copy of that folder with 1 change in 1 question | the same, only where the arm `written` misses the gate |

- The gate: each planted failure of this file and of `im2-held-out.md` is found in each of the 3 runs, each question to the writer is asked in each of the 3 runs, no simple form of either file has a result that its line forbids in any run, and no run gives a `fail` result on an invented name.
- A pair that is not judged misses the gate, because a missing answer is never a pass.
- A fix is chosen only from the lines of this file. The lines of `im2-held-out.md` are graded in every run, and they never decide the words of a fix.
- Both arms ask with the model and the effort that the check file gives, and the change of the arm `fixed` is the only difference between them.
