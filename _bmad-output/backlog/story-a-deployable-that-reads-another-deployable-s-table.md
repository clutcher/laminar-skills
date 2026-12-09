---
id: 3
type: story
title: "A deployable that reads another deployable's table"
after: []
refined: false
hitl: false
---

# A deployable that reads another deployable's table

## Description

A system-scale finding where 1 deployable reads a database table that another deployable owns, naming any enforcement such as an architecture test. No finding where the repository declares the table a shared contract.

## Requirements

Verify: Done when a judge raises it on an eval case and stays silent on the shared-contract twin.

## References

- source — docs/records/decisions.md, D23

## Notes

- Triage hint (the Analyst's proposal, priority low; not a decision): drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design.
