---
id: 2
type: story
title: "Refuter and verifier: shown called code decides only facts of the call"
parent: epic-release-0-80-0
after: [1, '1.3']
refined: false
hitl: false
---

# Refuter and verifier: shown called code decides only facts of the call

## Description

The refuter and the verifier now see the code that the method of a finding calls; the wording says that this code decides only what the call returns or changes, and never turns a named call into an unnamed detail (*What Simple Means*, *Prediction*). The *Your message* item of the refuter names every line of called code that the refute file shows. Touches `refuter.md` and `verifier.md`.

## Requirements

Verify: Done when the wording test passes with its controls.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — docs/records/decisions.md, D351

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because one-shot, release 0.80.0; a false kept finding counts against the 0 after round 1.
