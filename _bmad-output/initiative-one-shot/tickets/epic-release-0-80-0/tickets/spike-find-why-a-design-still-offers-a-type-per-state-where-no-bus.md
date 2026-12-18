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

After 0.79.2 changed the texts on a type per state, a later design proposed a closed set of state types for 1 thing, each with its own fields, argued from fields that would be empty in some states and from the belief that the review would not pass without it. Waiting, failing and running follow each other in 1 life, and no business rule forbidding the fields was found, so by the text of 0.79.2 the split should not be offered. Of the 2 known runs, the later one has its plugin version (0.79.2), starting commit, plan commits, input and full results, and its input already forbids a type per state. The earlier run, which proposed the state type, no longer exists and nothing more arrives, so the spike works with what the notes folder holds.

The question: which text or judge of the current version pulls a design toward a type per state, or toward a new record that groups the data of a state, where no business rule forbids a field. Limit, stated once: the spike shows what the current version does on a shop case, and it cannot prove where the type of the real run came from, so no line of this ticket promises that proof. Nothing waits on the answer; story 2.32 does not wait for this spike. The answer goes into the Notes of this ticket, and each fix becomes its own ticket.

## Approach

1. At $0, read the texts of the design and of its judges on this branch for what pulls toward a type per state or toward a new record that groups the state data, and read the stored design runs for both shapes (a sealed state type, and a record that groups the status, the due time and the count of failures).
2. State the estimate of the design runs of step 3 and wait for the approval of the maintainer.
3. Run the design on a shop case with several statuses, fields that only some statuses use and no word on a state type in the input: 1 arm with starting code that holds no state type, and 1 arm whose starting code holds a sealed state, each arm repeated. The sealed arm runs only where the plain arm shows no fault; it did not run, see the notes. Count per arm which runs offer a type per state or a record that groups the state data.
4. Keep the shop case as an eval case of the design, with a clean form that the review accepts.
5. Write the answer into Notes, and file each fix as a backlog ticket; change no text in this spike.

## Acceptance Criteria

1. **Texts read:** Name the texts of the design and of its judges that pull, or state that none does. Verify: the Notes hold the files and lines read at $0, and the stored design runs read for both shapes.
2. **Runs counted:** Count the runs of both arms on the shop case. Verify: the Notes hold the estimate before and the measured cost after, with the count per arm, after the maintainer approved the estimate.
3. **Case kept:** Keep the shop case as a design eval case. Verify: the case folder path stands in the Notes.
4. **Limit stated:** State that the result shows the current version only. Verify: the Notes hold the line that says the origin of the type of the real run is not proved.
5. **No fix here:** Keep every text of the plugin unchanged by this spike. Verify: `git diff` of the spike shows no file under `plugins/` other than the eval case.
6. **Owner sign-off:** Confirm the answer with the maintainer. Verify: a dated line in the Notes names the maintainer's confirmation.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-find-why-the-design-invents-domain-types-for-the-empty-case.md, story 2.19, REQ-06 and REQ-07
- source — docs/records/decisions.md, D439
- related — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-the-design-asks-the-2-detection-questions-of-the-book-of-a-s.md, story 2.34, which holds the schema types and leaves the type per state to this spike
- background — .workspace/projects/<project>/notes/2026-12-16-second-type-and-schema/, missing.md, conversation-2-domain-model.md and the folder designs/, which holds 2 rendered overviews of designs and not the results folder, so the spike works with what the folder holds

## Notes

- 2026-12-16: filed by the maintainer's ruling; the first step then waited on a person, and that wait ended on 2026-12-16 (see below).
- 2026-12-16 material arrived and checked against the notes folder (missing.md, analysis.md, the folder design-results): the later run of the design ran on plugin 0.79.2, with a recorded starting commit, 5 plans with their plan commits, its input and its full results (models, shape runs, returns of the judges). Its input rejects the state type that the earlier run proposed, in these words: no summary type, no state that binds fixed data to a status, 1 enum for the whole life of a job, and the status, due time and failure count are fields of each job record. So the later run cannot show whether the design offers a type per state by itself, because its input already forbids one.
- 2026-12-16 ruling relayed by the session that holds the notes: the earlier run no longer exists and nothing more arrives, so the spike works with what the notes folder holds; the block of this ticket is removed. The 3 suspects stay unproved.
- 2026-12-16 fact checked in the results of the later run: although its input forbids a type per state, the design still recommended 1 record for the status, the due time and the count of failures of a job, in place of 3 components on each job record, as the 1 owner of the start state; the user then answered that question with that record. So a design can offer a record that groups state data where the input says the data stay fields of the job.
- 2026-12-16 suspects, all unproved: (1) older published reviews, at 0.79.1, asking about a state beside fields that only some states use, which the notes state and nobody has checked; (2) the state carried over from the starting code, which is not shown, since the later run starts from code that holds none of the proposed types; (3) a reply draft that describes the state type as the model before the work starts: the draft stands in the notes folder (an ignored folder, which a plain search skips) and its lines say that the missing abstraction is a sealed state and "before I start, here is the model", which supports the suspect and does not prove it, because the time of the draft is not known and the chat says that the design skill made all of it.
- 2026-12-16 read at $0, first part of step 1: the texts that could pull are the Exclude Illegal States entries of the prevention judge (a type that lets a state hold a field that a rule forbids there is 1 finding on the type), section 2 of the code-style correctness text and section 4 of its Java conventions (a sealed type with a record per case). Each asks for states that are outcomes excluding each other; none speaks of a record that groups the data of a state.
- Contrast, a fact of the same work: a person kept 1 schema type and did not split it by state, which is the form that D439 asks for.
- Background documents: they stand only in the main checkout of the person who runs the session, not in a worktree or a new clone, so ask that person for the path; read README.md of that folder first. They are background on 1 real case, so an eval case is written fresh in a shop domain and takes no code, name or sentence from them, and a shape seen there is never a rule.
- 2026-12-16 step 1 at $0 (report 2026-12-16-type-per-state-cause.md, outside the repository): the stored models hold a type per state with no business rule in 1,231 models of 5 runs, all on texts before 0.79.2, and in none of about 38 runs after it; no later run has a field that a state drops again, so the shape of the real case is not measured. 3 pulls were left in the texts: no shipped text says that a field that a state drops again is no rule (D439 says it), the Java conventions give the sealed form with no condition and are read after the correctness text, and designing.md leaves out the condition of the book that the business treats the fields as 1 whole. 4 text changes are proposed and none is tested. The shop case, 1 delivery with 5 statuses, is built at $0.
- 2026-12-17 go of the maintainer for the design tests of this spike, 1 at a time, up to $40 in total. Run 01, plain arm ($6.57): pass; the design keeps an enum and 2 plain fields in all 3 shape runs, asks the user on a type per case and recommends 1 record. Run 02, plain arm ($5.53): pass. Spent $12.10 of $40.
- 2026-12-17 first reading of runs 01 and 02: the prevention judge asks, in every shape run or in all but 1, whether each status should have a type of its own; the line that placed the pull in the judge and not in the design texts was wrong, as run 03 shows below. The design adds a check to the constructor that refuses the time outside 2 statuses, the judge reads that check as a rule of the business, and its entry on a type that refuses a field by itself offers a type for each case. The design left each item with a reason. The fix is story 2.52, which goes through the A/B of the judge (under $5) before the sealed arm runs, because that arm would meet the same judge. The state of that day was in progress; run 03 and the sealed arm are settled in the notes below.
- 2026-12-17 run 03, plain arm ($4.72): fail. The design makes DeliveryStatus a sealed interface with a record per status in its first model, before any judge reads it, and names the sentence of the plan that the time is over once the delivery is held or out. So the pull stands in the texts of the design and in the prevention judge. By the pass rule the plain arm stops, at 1 fail of 3 on the old texts, and the sealed arm did not run, because the plain arm already shows the fault, so a sealed starting code could add nothing before the fix. Total spent on this spike and story 2.52: $35.10 of $40.
- 2026-12-17 answer: the cause stands in the texts of the design (correctness.md section 2, java.md, designing.md, design-model.md) and in the prevention judge, which read a check that the change adds, or a field that a state drops again, as a rule of the business and ask for a type per status. The answer is story 2.52, with the fixes 315b8b04 and 0022bb89 and the probe, the A/B and 1 full design run named there. Limit: this shows what the current version did and does not prove where the type of the real run came from; the 3 suspects stay unproved.
- 2026-12-17 the maintainer's confirmation is open, and it is the last step before done. The sentence to confirm: "In the current version before story 2.52, the texts of the design and the prevention judge read a value that only comes and goes with a state as a rule of the business and so offered a type per status; story 2.52 removes both pulls, and where the type of the real run came from stays unproved."
- 2026-12-18 closed by the maintainer with this answer: Before 2.52 the design texts and the prevention judge read a value that only comes and goes with a state as a business rule and offered a type per status; the real run's origin stays unproved.
