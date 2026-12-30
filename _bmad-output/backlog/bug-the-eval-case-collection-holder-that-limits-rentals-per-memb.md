---
id: 119
type: bug
title: "The eval case collection-holder-that-limits-rentals-per-member holds a fixture fault"
parent: backlog
after: []
refined: false
hitl: true
risk: low
---

# The eval case collection-holder-that-limits-rentals-per-member holds a fixture fault

## Description

The clean twin `collection-holder-that-limits-rentals-per-member` holds a plural holder `MemberRentals` that keeps the rentals of every member, while its name predicts the rentals of 1 member. The class judge raises Prediction Failure on it in 11 and 12 of 12 calls, in both arms of the A/B of story 2.19, so the old body does the same and the fault is the case, not the wording. The case is older than the story and tests a form that the rule of the author no longer accepts. Reproduce: run the case against the class judge and read the forbidden line `Class MemberRentals, Prediction Failure`. Cause hypothesis: the fixture holder is named for the member while it holds all members; the case needs the ruling of the author to rename it to a singular holder such as `MemberRentalLedger` and keep it clean, or to retire it.

## Requirements

Verify: Done when the case is renamed or retired by a ruling of the book's author, and the class judge raises no forbidden line on the renamed case in a run of 12 calls, or the case is out of the suite.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- source — .claude/skills/test-agent-wording/records/2026-12-10-judge-class-pretend-domain-types.md, the readings of the A/B arms
- source — .workspace/reports/2026-11-19-java-evals-by-project-conventions-plan.md, the plural names that are the fault

## Notes

- 2026-12-11: filed from story 2.19; status draft.
- 2026-12-30 — related: story 3.15, the correction of wrong cases of the initiative one-shot reads this ticket. It stays here and is not taken in.
