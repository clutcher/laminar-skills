---
id: 1
type: story
title: "Test judge wordings for 3 forms the book leaves open"
after: []
refined: false
hitl: false
---

# Test judge wordings for 3 forms the book leaves open

## Description

The test-method judge raises an assertion in the Given that only confirms the setup. It does not raise a check of a call on a substitute with an argument captor, because its read-back clause reads the captor as a read-back. The method judge raises a query that writes a log line.

## Requirements

Verify: Done when 3 wordings land in `judge-test-method.md` and `judge-method.md` with their wording tests, or each is ruled out.

## References

- source — docs/records/decisions.md, D282

## Notes

- Triage hint (the Analyst's proposal, priority medium; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
