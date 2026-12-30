---
type: epic
title: "The code review runs on the new engine"
parent: initiative-code-review-on-the-new-engine
covers: [CAP-2]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5]
sources: [docs/records/decisions.md]
companions: []
after: [epic-engine-is-ready]
refined: false
risk: high
status: done
---

# The code review runs on the new engine

## Description

The code review moves onto the new data and the new engine in 1 pass, on a branch of its own that starts from the parts 10a to 10g, with no reading back into old words and no option that chooses, and the proof comes once at the end (D524 (zz)).

## Outcome

A person who runs the code review gets the same report as before, now from the engine that both reviews share.

## Invariants

- **INV-1 — Equal proof:** IF a change of the move gives a message of the code review that differs from the stored one, or an output of the merge or a report that differs from the new baseline, THEN the builder shall not land the change. The new baseline is what the code before the first change writes on the stored returns, because the merge of today writes more files than the stored runs hold.
- **INV-2 — Proof before payment:** The builder shall prove a change on stored messages at no model cost before any paid run reads the change.
- **INV-3 — Paid runs within limits:** Every paid run of this initiative shall follow the spending limits of `.claude/rules/session-work.md`, section 3, with its estimate stated before it and its measured cost after it.
- **INV-4 — Old path stays:** The code review shall run on its present path until the switch lands.
- **INV-5 — No client words:** Every file of this initiative shall name a project only as "the project" or by its project alias, and shall hold no code of a project.

## Requirements

- **E02-REQ-01 — Data first:** WHILE the present engine of the code review runs, the code review shall hold its abstractions in the new form, and WHEN the pass is built, all its data.
- **E02-REQ-02 — Proof of the parts on the main branch:** WHEN a part of story 2.1 is compared with the stored runs, the code review shall give equal messages and an equal report.
- **E02-REQ-03 — 1 pass:** WHEN the pass is built, the code review shall run all its judges, the screen, the refuter, the verifier and its callers on the new engine, with no old path beside the new one and no option that chooses.
- **E02-REQ-04 — Proof at the end:** WHEN the pass is joined, every message to an agent shall equal the stored one and the stored answers shall give the same reports, both at no model cost, apart from the known differences of section 9 of the architecture.
- **E02-REQ-05 — Code cases before the suite:** WHEN the pass is proved, about 10 cases shall start and end on the new engine before the full suite runs.
- **E02-REQ-06 — Full suite once:** WHEN the about 10 cases are read, the full code eval suite shall run 1 time on the new engine.
- **E02-REQ-07 — New miss:** IF a case newly fails, THEN it shall run 3 more times on both engines, and only a case that fails more often on the new engine shall stop the switch.
- **E02-REQ-08 — 1 switch:** WHEN the suite stops nothing, the code review shall switch to the new engine 1 time for all judges together.

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **2.1** | The abstractions in the new form | E02-REQ-01, E02-REQ-02 | INV-1, INV-2, INV-4 | none |
| **2.14** | Package A: the ground | E02-REQ-03 | INV-2, INV-4 | none |
| **2.15** | Package B: the records | E02-REQ-01, E02-REQ-03 | INV-2, INV-4 | none |
| **2.16** | Package C: the enrichments | E02-REQ-01, E02-REQ-03 | INV-2, INV-4 | none |
| **2.17** | Package D: the judges | E02-REQ-03 | INV-2, INV-4 | none |
| **2.18** | Package E: the findings and the report | E02-REQ-03 | INV-2, INV-4 | none |
| **2.19** | Package F: around the pass | E02-REQ-03 | INV-2, INV-4 | none |
| **2.11** | The join, the proof and the bug fixes | E02-REQ-04 | INV-1, INV-2, INV-3, INV-4 | none |
| **2.12** | The check that the code review can do all of it | none of its own | INV-3 | none |
| **2.9** | The skill `abstraction-review` goes, on the yes of the user | none of its own | none | none |
| **2.20** | The fold of the fixes and the review by the user | none of its own | INV-2, INV-3 | none |
| **2.21** | The smoke run of about 10 cases | E02-REQ-05 | INV-2, INV-3 | none |
| **2.3** | The full suite and the switch | E02-REQ-06, E02-REQ-07, E02-REQ-08 | INV-3 | none |
| **2.10** | The fixes module by module after the switch | none of its own | INV-3 | none |

Stories 2.2, 2.4 to 2.8 and 2.13 are dropped, and each names the stories that took its requirements.

## Done when

- The parts 10a to 10g of story 2.1 have their comparisons, with equal messages and an equal report.
- The 6 packages are joined, the proof at no model cost passes on every row, and each bug of the fresh reader is fixed or has a written reason.
- The skill `abstraction-review` went on the yes of the user, after the check of its functions, or stays on the no of the user.
- The review by laminar ran and the user read the change before the full suite.
- After the switch, each module has its fixes or a written reason, its row in the ledger, and the same review ran again (D524 (ccc)).
- About 10 cases and the full suite ran on the new engine, with estimate, go and measured cost.
- No case fails more often on the new engine than on the present one, and the switch landed.

## Boundaries

- Non-goal: a changed rule or wording of a judge, and a split of a judge; that is epic split-judges-by-failure.
- Non-goal: a switch judge by judge.
- Touch point: the skill `design`, whose shape check runs the judges of the code review; owner: the skill `design`.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/initiative-code-review-on-the-new-engine.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md
- source — docs/records/decisions.md, D524 (yy) and (zz)

## Notes

- Decision: 2026-12-27 — D524 (yy): the data of the code review takes the new data structures first, in place of the older plan that kept its old fields until after the switch.
- Decision: 2026-12-27 — the data stage is split into 5 stories, because each part has its own proof. The build order is 2.1, 2.4, 2.5, 2.6, 2.7, 2.2, 2.3. The 5 stories change the same scripts, so each waits for the one before it.
- Decision: 2026-12-27 — 5 old forms live on after the data stage, and story 2.7 names each one.
- Assumption: the places of a repeated decision stay an enrichment in the data stage, because the present judge reads them so.
- Assumption: the old ids of the judges stay in the files that tools read, and the new id stands beside them.
- Open question: the session of the engine stage must start more rounds than today and may stop too early.
- Decision: 2026-12-28 — 2 drafts are added. Story 2.8 moves the engine into the skill `review` between 2.7 and 2.2, because `review` may never import `abstraction-review`. Story 2.9 removes the skill `abstraction-review` after 2.3, and the last word of the user on it is open. The build order is 2.1, 2.4, 2.5, 2.6, 2.7, 2.8, 2.2, 2.3, 2.9.
- Decision: 2026-12-28 — the reviews come near the end (D524 (yy)). After 2.2 come 2.10, cycles of the skill `review` and fixes by the writers of the skill `design`, then 2.11, the review for bugs with the tests, then 2.3 with the full suite and the switch. The build order is 2.1, 2.4, 2.5, 2.6, 2.7, 2.8, 2.2, 2.10, 2.11, 2.3, 2.9.
- Decision: 2026-12-28 — the folders of the check files stay as they are in the skill `review`, and story 2.8 moves the shipped ones (D524 (yy)). Story 2.12 checks that the code review can do all that the skill `abstraction-review` can, and 2.9 starts only after it. The build order is 2.1, 2.4, 2.5, 2.6, 2.7, 2.8, 2.2, 2.10, 2.11, 2.3, 2.12, 2.9.
- Decision: 2026-12-28 — story 2.13, the engine reads the file of the code review (step 14b), stands between 2.7 and 2.8. The build order is 2.1, 2.4, 2.5, 2.6, 2.7, 2.13, 2.8, 2.2, 2.10, 2.11, 2.3, 2.12, 2.9.
- Decision: 2026-12-28 — D524 (zz) replaces the 2 stages with 1 pass. Stories 2.2, 2.4 to 2.8 and 2.13 are dropped, and 2.14 to 2.19, the packages A to F, take their place: A first, then B to F at the same time. The build order is 2.1, 2.14, 2.15 to 2.19, 2.11, 2.12, 2.9, 2.10, 2.20, 2.21, 2.3. The older decisions on the build order and on the hidden option no longer hold.
- Decision: 2026-12-28 — INV-1 and INV-2 hold for the pass as 1 change: no package has a full comparison, and the branch does not land while the proof of story 2.11 has a difference with no name.
- Decision: 2026-12-28 — each paid run needs the go of the user.
- Decision: 2026-12-28 — the move of the 3 rules of `--from-code-run` into the checks, once in story 2.2, waits for the split of the judges, by section 9 of the architecture.
- Decision: 2026-12-29 — stories 2.14 to 2.19 are in review on the branch `write/new-engine`, 2.11 is in progress and 2.12 is in review.
- Decision: 2026-12-29 — D524 (ccc): the engine becomes the main local version before the findings inside the modules are fixed, so story 2.10 moves to the end of the build order and holds the fixes module by module; story 2.20 waits on story 2.9. The build order ends 2.9, 2.20, 2.21, 2.3, 2.10.
- Decision: 2026-12-29 — D524 (eee): the release 0.80.3 comes before the fixes by module of story 2.10, so the build order ends 2.9, 2.20, 2.21, 2.3, the release, 2.10.
- 2026-12-29: stories 2.9, 2.11 and 2.12 are done; story 2.3 stays open on the 2 conditions in its notes.
- 2026-12-30 — closed by D526 (b): the code review runs on the new engine since 0.80.3, which is its proof. The fixes of the product code follow the split of the judges (D526 e), by INV-3 of epic-judges-become-small-questions.
