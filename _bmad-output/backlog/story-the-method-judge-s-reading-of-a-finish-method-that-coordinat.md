---
id: 15
type: story
title: "The method judge's reading of a finish method that coordinates 4 steps"
after: []
refined: false
hitl: false
---

# The method judge's reading of a finish method that coordinates 4 steps

## Description

The repair case keeps an Unnamed Part Failure on its finish method in every run, and each run leaves a different step inline. Find whether the writer or the judge causes it.

## Requirements

Verify: Done when the cause is read and ruled.

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): idea, with the trigger: a compare run keeps an Unnamed Part Failure on a method that coordinates several steps, with a different step left inline per run.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-12: 3 code-style writer cases fail the same way in every run, the repair case forbids a finding that its own task asks for, and the lending smoke case never ran; the new story in epic-stable-eval-suite reads the writer against each case.
