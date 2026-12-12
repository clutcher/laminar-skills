---
id: 128
type: story
title: "Measure a validator that keeps the find-a-problem-then-require-none method pair of the helper it replaces"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Measure a validator that keeps the find-a-problem-then-require-none method pair of the helper it replaces

## Description

A design run created a validator that keeps the 2-method pair of the helper it replaces: 1 method finds a problem in a value, and 1 method requires that there is none, so the second only calls the first and raises where it finds one. In 3 shape runs the judges saw the shape and did not flag it, while the closing review of the run raised it. 1 miss of a judge is no ground for a rule (authority, section 5), so the first step is to measure the miss. Write a design eval case in a shop domain whose design replaces a helper that has such a pair by a validator that takes the domain object, such as an order validator beside a helper that finds the first problem of an order and requires none, with the expected line or the forbidden line fixed in the case before any run. Run the case on the current texts at 3 runs and read the share of runs that keep the pair. A rule of the design or review texts changes only after that count shows the miss is repeatable, and then it names its book sentence or states that it is a project convention. This story adds no rule.

## Requirements

Verify: Done when the case is written with its reading rule fixed before the first run, the current texts have run on it 3 times, the count of runs that keep the pair is in the notes of this story, and a follow-up story for a text change is filed only if the count shows a repeatable miss.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-triage-the-open-items-of-the-compare-10-closing-reviews.md, story 2.18
- context — .claude/rules/authority.md, section 5
- context — docs/records/decisions.md, D339

## Notes

- 2026-12-12: filed from the triage of story 2.18; status draft. The first step measures the miss and changes no text.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-43: the writer A/Bs of the validator owner (T4, T5 and g33) never got a graded review.
