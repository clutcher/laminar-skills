---
id: 88
type: story
title: "A writer that writes only through the shell gets no conventions"
after: []
refined: false
hitl: false
---

# A writer that writes only through the shell gets no conventions

## Description

`plugins/laminar/hooks/conventionHints.mjs` adds the conventions only after a Write or Edit call.

## Requirements

Verify: Reopens on a call that changed code only through the shell and read no conventions file.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): idea, with the trigger: its own, a design writer that changed code only through the shell and read no conventions file.
