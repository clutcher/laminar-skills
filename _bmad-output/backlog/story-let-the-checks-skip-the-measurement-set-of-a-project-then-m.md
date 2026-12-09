---
id: 103
type: story
title: "Let the checks skip the measurement set of a project, then move it into the project folder"
after: []
refined: false
hitl: false
---

# Let the checks skip the measurement set of a project, then move it into the project folder

## Description

The checks read every file of `.workspace/`, and a measurement set holds whole clones of project repositories, so the set stays where the local setting `measurementSetFolder` names it. The checks learn to skip a measurement set, and then the step of the cut-over that moves the set into the project folder runs.

## Requirements

Verify: Done when the checks skip a measurement set, the set stands in its project folder, and the paths in the notes of its runs still resolve.

## References

- source — docs/records/decisions.md, D410

## Notes

- Set aside by D410 on 2026-12-08: the move waits for the checks to skip a measurement set.
