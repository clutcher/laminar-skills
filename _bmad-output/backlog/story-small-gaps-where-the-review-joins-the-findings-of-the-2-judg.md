---
id: 196
type: story
title: "Small gaps where the review joins the findings of the 2 judges of an abstraction"
after: []
refined: false
hitl: true
risk: low
---

# Small gaps where the review joins the findings of the 2 judges of an abstraction

## Description

The review of 0.80.1 reads each folder and each class with 2 judges and joins their findings on the same missing part. 5 small gaps of this work are left: overloads read as 1 member, a class with no inner abstraction still needs an answer, a joined finding is checked against an earlier shape run by the id of 1 judge, the count of findings at 1 line depends on which judge found them, and 1 sentence of the decider rules leaves open whom to ask.

The paths below are relative to `plugins/laminar/skills/review/scripts/` unless they start at the repository root.

| Gap | Place |
| --- | --- |
| Overloads read as 1 member, so findings on `find(String)` and `find(Long)` are joined | `readMemberName` in `review/render/verdicts/SameDetailFold.mjs` |
| A class with only a constructor, such as an exception, has no inner abstraction, and its judge must still return 1 answer or more | `minItems` of `innerAnswers` in `plugins/laminar/workflows/review-judge.js` |
| A joined finding is checked against an earlier shape run only by the id of the judge whose finding leads, so where the shape run is older than the second judge, the same finding moves to the items to consider or stays kept by which judge leads | `moveToConsiderTheJudgedUnchanged` in `review/render/verdicts/SettledFindings.mjs` |
| A Prediction Failure and an Unnamed Part Failure at 1 line are 1 combined finding where 1 judge call found both, and 2 findings where the leading Unnamed Part Failure comes from the other judge | `foldTheSameLineChecks` in `review/render/verdicts/SettledFindings.mjs` |
| The sentence on a ruling whose question does not give the answer says to ask the person, and does not say that a critic comes first by section 2, or whether the maintainer or the book's author answers | `.claude/rules/decider.md`, section 4 |

## Requirements

- **REQ-01 — Scripts and workflow:** Each of the first 4 gaps shall have a fix with a test that fails before it, or a decisions record entry shall say that the gap stays.
- **REQ-02 — Rules sentence:** The sentence shall send the question by section 2 to the maintainer, or to the book's author where the rule is narrower than the book, or a decisions record entry shall say that it stays.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Each of the first 4 gaps | The test passes, or the decisions record entry stands | The tests of the review scripts and the fake run |
| REQ-02 | The sentence of section 4 | It names the critic and who answers | Read |

Verify: Done when each of the 5 gaps has a fix with a test, or for the rules sentence a changed text, or a decisions record entry says that it stays.

## References

- related — epic-belonging-with-siblings

## Notes

- 2026-12-24: filed; not scheduled.
