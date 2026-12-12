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
- 2026-12-12 outcome: done. The A/B record `.claude/skills/test-agent-wording/records/2026-12-12-refuter-called-code.md` (with `2026-12-12-verifier-called-code.md` for the verifier) shows 3 arms, old, 2.2 and both stories, with 12 chains per arm, each chain a refuter then a verifier. Target, a forbidden Unnamed Part Failure: it survives 12 of 12 with the old bodies, 7 with the 2.2 wording and 4 with both stories, and 4 of the 5 rejections and 6 of the refutations quote the new sentence. The 7 positive controls, true expected claims whose refute file shows called code, survive 12 of 12 on the old and the 2.2 arm and are never refuted. The reading rule written before the first call passes: the target survives at least 4 fewer times, and every positive control holds. The verify stage of this change ran together with that of story 2.23, on the 242 stored runs of the release suite eval-r790b merged again, 0 failed runs; the whole A/B of both stories cost $26.67 measured (estimate about $20.7 and $6.5), inside the stop of $42.
