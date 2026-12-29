# IM1: the held-out case file

No tuning reads this file. It lists the held-out items of check IM1 and says how they are read. Each line stands in the `held-out.md` of its case under its label. A planted failure of check IM1 is 1 decision to which 2 places give different answers, or which 2 abstractions each make on their own. Each row names both places, in the order of the document.

- Check: IM1, Incomplete Mental Model
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/incomplete-mental-model/IM.mjs`, in it the check `IM/decisionInSeveralPlaces`
- Question files: `IM1` to `IM7`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/`

## Planted failures

The held-out set holds no planted failure of check IM1.

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `arch-enterprise-of-a-shop-group` | H-F2 | `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/price-of-a-returned-product` | `Price of a returned product` | `AD-5 — A store sets no price of its own` | 90 |
| `arch-enterprise-of-a-shop-group` | H-F4 | `document:/invariants-and-decisions/ad-4-stores-keep-selling-when-the-network-is-down/offline-till-prices`, `document:/invariants-and-decisions/ad-5-a-store-sets-no-price-of-its-own/store-price-rule` | `Offline till prices`, `Store price rule` | `AD-4 — Stores keep selling when the network is down`, `AD-5 — A store sets no price of its own` | 83, 89 |

## The held-out read

The held-out read shows whether the check holds on items that no tuning of its question files read. It grades the held-out items in the runs of the per-case A/B of `im1.md`, on the frozen abstractions file of each case above, and it starts no run of its own.

- The check holds where each question to the writer above is asked in each of the 3 runs, with both places, and no simple form above has a result that its line forbids in any run.
- No question file quotes an item of this file, and no fix of a question file is chosen from it.
- Where the check does not hold after 1 fix, a larger model is tried only by the key `model` of a step in a copy of the checks folder, and it is measured as an arm of its own.
