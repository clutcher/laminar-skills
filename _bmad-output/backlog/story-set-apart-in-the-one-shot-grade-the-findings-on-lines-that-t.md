---
id: 130
type: story
title: "Set apart in the one-shot grade the findings on lines that the run only inlined or renamed"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Set apart in the one-shot grade the findings on lines that the run only inlined or renamed

## Description

The closing review of a design run keeps the branch merge base as its kind base (ruling of 2026-12-12 on story 2.13), so a kept finding can stand on a line that the run only inlined, renamed or extracted, which the grade counts against the goal of 0 although the line changed in no meaning. `grade-one-shot.mjs --run-range` already counts apart a kept finding on lines that the run left byte for byte. Extend it to set such findings apart in its output as well: where a kept finding stands only on lines whose diff over the run range is an inline or a rename of a local, the grade lists it under its own heading and leaves it out of the count of kept findings against the goal. It changes only the grader under `plugins/laminar/evals/`; no text, script or rule that ships changes, and the review and its kind base stay as they are.

## Requirements

Verify: Done when a test of the grader with a fixture holds 1 finding on an inlined line and 1 on a renamed local, which the grade lists apart, and 1 finding on a line changed in meaning, which it counts; and the grade of a stored run without such lines stays equal.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-review-lines-changed-only-by-an-inline-a-rename-or-an-extrac.md, story 2.13
- context — plugins/laminar/evals/grade-one-shot.mjs
- context — .claude/skills/run-checklist/tests/review-scripts/grade-one-shot.test.mjs

## Notes

- 2026-12-12: filed from the ruling on story 2.13; status draft.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-3: the one-shot grade has no 'tail' mark (R56) and charges by abstraction span, not by cause lines; see also backlog 43. Until this lands, story 2.22 grades item by item by hand.
