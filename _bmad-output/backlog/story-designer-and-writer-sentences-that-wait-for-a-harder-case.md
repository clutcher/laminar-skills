---
id: 74
type: story
title: "Designer and writer sentences that wait for a harder case"
after: []
refined: false
hitl: false
---

# Designer and writer sentences that wait for a harder case

## Description

The fix of a design finding keeps every output and failure of the old code; a sibling-rename sentence; the sentence of the writer body for a file line of a later group; and the 2 sentences of the kind sequence. Touches `designing.md`, `kind-sequence.md` and `design-writer.md`.

## Requirements

Verify: Reopens on a case where the old text loses a throw, or a writer stop.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): idea, with the trigger: its own, a case where the old text loses a throw, or a writer stop.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-21: add rechecks for a body that loses a throw and for a test finding with no designed test, and a harder case that could show a lost throw.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-22: 2 notes on the order of the designer's fix moves wait here (rec 2998 of .workspace/decisions.md).
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 3 items of the reference-case run to this ticket (CC2, CC10, R1; a fix that dropped a named failure, a sibling rename done in 1 place only, and the own fix of step 9 with no check of its diff).
