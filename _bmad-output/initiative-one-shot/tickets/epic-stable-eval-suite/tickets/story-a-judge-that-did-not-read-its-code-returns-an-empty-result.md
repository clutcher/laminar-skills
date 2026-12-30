---
id: 2
type: story
title: "A judge that did not read its code returns an empty result"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
---

# A judge that did not read its code returns an empty result

## Description

A judge call that never read its code under review returns no findings and counts as a clean unit. A guard in `review-judge.js` makes it a not-run.

## Requirements

Verify: Done when the guard lands with its gate, or the existing unread-unit check is shown to cover it.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): keep, because one-shot; a judge that reads nothing gives a false 0, so the one-shot measure needs the guard or the proof that the unread-unit check covers it.
- 2026-12-30: left open. Missing: a guard, or a record that the unread-unit check covers it. `suite-unread.mjs` and its test cover eval suites, not the review of a user.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.18, by D526 (a).
