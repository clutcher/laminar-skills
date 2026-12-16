---
id: 140
type: story
title: "A configuration key that holds a folder segment is judged as an id"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# A configuration key that holds a folder segment is judged as an id

## Description

A configuration key that holds a folder segment is judged as an id, which is a wrong finding. Teach the judge or the script to tell a folder segment from an id.

## Requirements

Verify: Done when an eval case with such a key raises no id finding, and its wording test passes with its controls.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-25

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-25; its sources: rep A4; size S).
- 2026-12-16: result of story 2.47, item L13 (the settings key filled by a store id): the false finding stood in 12 of 12 calls of the old judge-variable.md (step 1.1, $1.09). 3 wordings were tried, one change each, 196 calls, about $1.60: 12 of 12 with variant 1, 12 of 12 with variant 2 and 9 of 12 with variant 3, against 12 of 12 with HEAD, and the sentence of the A/B of step 3.2 ($1.58) stood at 10 of 12 with it and 10 of 12 without it. By the pass rule no fourth wording is tried; judge-variable.md keeps the body of HEAD and no wording that helps was found. Each finding reads the variable that fills the key as what the key holds; the case is fair, since a store id can be the name of a folder. The control line lost calls to the usage limit, and no count of it can turn the result. This ticket stays open.
