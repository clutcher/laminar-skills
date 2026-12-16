---
id: 33
type: spike
title: "Find why a design still offers a type per state where no business rule forbids a field"
parent: epic-release-0-80-0
after: []
refined: false
hitl: true
risk: low
---

# Find why a design still offers a type per state where no business rule forbids a field

## Description

After 0.79.2 changed the texts on a type per state, a later design proposed a closed set of state types for 1 thing, each with its own fields, argued from fields that would be empty in some states and from the belief that the review would not pass without it. Waiting, failing and running follow each other in 1 life, and no business rule forbidding the fields was found, so by the text of 0.79.2 the split should not be offered. Two runs of the design are known. For the later run, the plugin version (0.79.2), the starting commit, the plan commits, the input and the full results are known; its input already forbids a type per state, so that run cannot show whether the design offers one by itself. For the earlier run, which proposed the state type, the plugin version, the input, the starting commit and the results are not confirmed.

The question: which text or judge of 0.79.2 still pulls a design toward a type per state where no business rule forbids a field. Nothing waits on the answer; story 2.32 does not wait for this spike. The answer goes into the Notes of this ticket, and each fix becomes its own ticket.

## Approach

1. Ask the person who ran the design for its results folder, its input and its starting commit; the spike waits on that person until the answer comes.
2. Read the plugin version that the run recorded, and the kind of input given to the skill.
3. IF the version is older than 0.79.2, THEN end the spike with that answer, and add at most 1 design case of this shape.
4. IF the version is 0.79.2, THEN read the stored run at $0: the design model, the returns of the judges and the texts they read.
5. Check the first suspect at $0: earlier published reviews, at least 1 at 0.79.1, asked about a state field beside fields that only some states use, under Exclude Illegal States, so the split may come from those older findings and not from the texts of 0.79.2.
6. Check the starting commit: the split may be carried over from state types already in the code.
7. Name the text or the judge that pulled, and check whether the input itself asked for or showed the split.
8. Write the answer into Notes, and file each fix as a backlog ticket; change no text in this spike.

## Acceptance Criteria

1. **Run found:** Record the plugin version and the kind of input of the design. Verify: the Notes hold the version and the kind of input, with no name of a project.
2. **Version ruled:** State whether the 0.79.2 texts were in force for that design. Verify: the Notes hold the line that says so.
3. **Suspect and start checked:** Record whether the older findings or the starting commit carried the split. Verify: the Notes hold the line for each, with the review version of the older finding.
4. **Pull named or case added:** Name the text or the judge that pulled, at $0 from the stored run, or add at most 1 design case where the version is older. Verify: the Notes name the text or the judge, or the design case file path.
5. **No fix here:** Keep every text of the plugin unchanged by this spike. Verify: `git diff` of the spike shows no file under `plugins/`.
6. **Owner sign-off:** Confirm the answer with the maintainer. Verify: a dated line in the Notes names the maintainer's confirmation.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19, REQ-06 and REQ-07
- source — docs/records/decisions.md, D439
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-the-design-asks-the-2-detection-questions-of-the-book-of-a-s.md, story 2.34, which holds the schema types and leaves the type per state to this spike
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, missing.md, conversation-2-domain-model.md and the folder designs/, which holds 2 rendered overviews of designs and not the results folder, so the spike still waits on the person who ran the design

## Notes

- 2026-12-16: filed by the maintainer's ruling; the first step waits on a person.
- 2026-12-16 material arrived and checked against the notes folder (missing.md, analysis.md, the folder design-results): the later run of the design ran on plugin 0.79.2, with a recorded starting commit, 5 plans with their plan commits, its input and its full results (models, shape runs, returns of the judges). Its input rejects the state type that the earlier run proposed, in these words: no summary type, no state that binds fixed data to a status, 1 enum for the whole life of a job, and the status, due time and failure count are fields of each job record. So the later run cannot show whether the design offers a type per state by itself, because its input already forbids one.
- 2026-12-16 still missing, and the spike waits only on it: the results and the input of the earlier run, the run that proposed the state type, with its plugin version and its starting commit. The notes state that no results folder of it was found; the input of the later run names its folder, so it may exist with the person who ran it. The notes call that run the first redesign; another session counted it as the second run, so the count of runs needs 1 check with that person.
- 2026-12-16 suspects: the first suspect (older published reviews, at 0.79.1, asking about a state beside fields that only some states use) stands as written in the notes and is not checked. A third suspect, reported by another session and not proved, is that a reply draft describes the state type as the model before the design started, so it may have been an input of the design; the notes folder holds no such draft, so it is not supported by the material.
- Contrast, a fact of the same work: a person kept 1 schema type and did not split it by state, which is the form that D439 asks for.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
