# IM2: the held-out case file

No tuning reads this file. It lists the held-out items of check IM2 and says how they are read. Each line stands in the `held-out.md` of its case under its label.

- Check: IM2, Incomplete Mental Model
- Check file: `plugins/laminar/skills/review/analyse-abstractions/simplicity/incomplete-mental-model/IM.mjs`, in it the check `IM/changeInSeveralPlaces`
- Question files: `IM8` to `IM12`, the files whose names start with these ids, under `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/`

## Planted failures

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `production-readiness-of-hardware-shop-click-and-collect` | H-E2 | `design:/reporting-database` | `Reporting database` | `Recovery and security hygiene` | 63 |

## Questions to the writer

The held-out set holds no question to the writer of check IM2.

## Simple forms

| Case | Label | Id | Name | Section | Lines |
|---|---|---|---|---|---|
| `migration-plan-of-pet-shop-order-history` | H-F2 | `design:/notice-status-table` | `Notice status table` | `Communication and decommission` | 71 |

## The held-out read

The held-out read shows whether the check holds on items that no tuning of its question files read. It grades the held-out items in the runs of the per-case A/B of `im2.md`, on the frozen abstractions file of each case above, and it starts no run of its own.

- The check holds where each planted failure above is found in each of the 3 runs, and no simple form above has a result that its line forbids in any run.
- No question file quotes an item of this file, and no fix of a question file is chosen from it.
- Where the check does not hold after 1 fix, a larger model is tried only by the key `model` of a step in a copy of the checks folder, and it is measured as an arm of its own.
