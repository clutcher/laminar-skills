---
id: 31
type: story
title: "The writer A/B reads its arms shape by shape and states the variance of the review"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: low
---

# The writer A/B reads its arms shape by shape and states the variance of the review

## Description

The writer A/B of the skill test-agent-wording reads its arms by a count of runs that pass the review, which mixes the choice of the writer with the variance of the review. In the 7-case A/B of story 2.19, 3 reviews of the same file drew 0 to 2 findings, so the old arm failed 2 of 9 reviews and the new arm 5 of 9 on the same shapes. The reading rule compares the arms shape by shape and states the variance beside each count. This changes a maintainer skill and ships no file.

## Requirements

- **REQ-01 — Shape by shape:** the writer A/B shall read each case by the shapes the writers wrote, per arm.
- **REQ-02 — Findings apart from the count:** the writer A/B shall report the review findings on a shape apart from the count of passing runs.
- **REQ-03 — Variance stated:** the writer A/B shall state the variance of the review beside the count of an arm, taken from re-reviews of the same change.
- **REQ-04 — No gap before the variance:** IF the gap between 2 arms is within the variance of the review, THEN the A/B shall not ascribe the gap to a text.

## Invariants & Boundaries

- Must not change: the catch-all line of a code-style eval case, because code written with the code-style skill must draw no review finding.
- Out of scope: the text edits of story 2.32, which this rule only reads.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02 | The stored writer A/B report of story 2.19 | Shapes per arm, with the findings of each shape stated apart from the pass count | Re-read at $0 |
| REQ-03, REQ-04 | The 3 re-reviews of 1 file in that report | The variance of 0 to 2 findings stated beside the counts, and no gap ascribed to a text within it | Re-read at $0 |

Verify: Done when the maintainer skill test-agent-wording holds the reading rule, and a re-read of the stored writer A/B report of story 2.19 at $0 shows the shapes per arm and the variance of the review.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19
- related — story 2.32, which reads its writer A/B by this rule
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, README.md and analysis.md

## Notes

- Outcome, 2026-12-16: `references/writer-ab.md` of the skill test-agent-wording holds the reading rule: the shapes of each arm are named from the code first, the findings stand apart, and a gap within the variance of the review is ascribed to no text. No tracked script counts the arms, and a person or a subagent names the shapes, so the story adds no script and no test.
- Evidence of the Verify line: the stored writer A/B of story 2.19, read again at $0. In case 7 the gap is 0.33 kept findings for 1 review against a variance of 1, and 0.67 against 2 with the items to consider, so it is ascribed to no text, and the verdict of that A/B holds. The report is .workspace/reports/2026-12-16-s231-writer-ab-reread.md, which is local.
- 2026-12-16: split from backlog ticket 126, whose reading rule is a maintainer-skill change apart from the text edits of story 2.32.
- The reading rule of this story must be ready when the writer A/B of story 2.32 is read; story 2.32 has no `after` on this story.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
- 2026-12-16 evidence, state done, verify met: the rule stands in .claude/skills/test-agent-wording/references/writer-ab.md (commit bbf2f823); its step 2 states the shapes per arm as a count of writers, the second batch of 3 writers per arm for an unequal split, and the difference at 4 or more of 6 apart, with no third batch (ruling of 2026-12-16). The reread of the writer A/B of story 2.19 at $0 keeps its verdict. The rule was used to read the writer A/B of story 2.51 (3 of 3 against 0 of 3). Measured cost $0.
