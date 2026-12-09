---
id: 7
type: story
title: "Shrink the glossary slice to the term, its definition and its retired wordings"
parent: epic-a-tree-ready-to-publish
after: []
refined: false
hitl: false
risk: medium
---

# Shrink the glossary slice to the term, its definition and its retired wordings

## Description

Rebuild the tracked glossary slice so that each entry holds only the term, its 1-line definition and its retired wordings, and leave out every entry whose definition is not curated. The slice no longer holds the editorial log of the full glossary: manuscript line anchors, drafts, reviewer findings, dated editorial notes and notes to self. The builder `build-book-slice.mjs` writes the new form, and the checks that read the slice still pass.

## Requirements

Verify: Done when the slice holds no manuscript anchor, no editorial note and no entry with an uncurated definition, the checklist is clean, and the slice builder writes the same file again.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D412, D408
- source — .workspace/reports/2026-12-09-glossary-slice-review.md (local report; its findings are the ground)

## Notes

- Reach: the fix is folded into the unpushed commit that adds the slice, by D416, so the editorial text never enters public history.
