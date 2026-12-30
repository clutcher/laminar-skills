---
id: 18
type: story
title: "A writer answer for a finding a fact shows false"
after: []
refined: false
hitl: false
parent: epic-release-0-81
---

# A writer answer for a finding a fact shows false

## Description

`rule-says-otherwise` needs a named rule, so a self-check finding that a writer thinks is wrong falls to changes-the-model. The idea is that a writer may reject a finding only with the evidence that the check of the finding names: the evidence is the fact that the check names, and a general rule such as a naming rule is no evidence against a review that judges otherwise. In the reference case, a self-check answered rule-says-otherwise on a general naming rule after a rename, and the review judged otherwise (item L6). Touches `design-writer.md` and the evidence script.

## Requirements

Verify: Done when a script test holds that the evidence script refuses a rejection with evidence the check of the finding does not name, and accepts one with the named fact; and the clause on a technical object stands in the body of the design writer and in naming.md, section 1, with equal words, with the A/Bs of the judges that carry it; the writer eval case and its A/B are dropped because the old writer body does not show the miss (step 1.2, 2026-12-16: changes-the-model in 3 of 3), by the rule fixed before the run; and the db-scheduler run shows no item of the kind that the story names (item L6 of its grade).

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because no ruling is in sight, and no compare run has shown it as a cause)
- 2026-12-16: the grade of the fix cycle compare-11 on release 0.80.0 (story 2.22) attributes 1 item of the reference-case run to this ticket (L6; a self-check answered rule-says-otherwise on a general naming rule after a rename, and the review judges otherwise).
- Was backlog 76. 2026-12-16: the go of the maintainer for the plan of the remaining work puts this story into the epic; its first trigger, the failed fix cycle of story 2.22, has come. The old block was the maintainer's ruling on the guard; the go of 2026-12-16 with the idea that a writer rejects a finding only with the evidence that the check names is that ruling.
- 2026-12-16 evidence, state open: the log of 2026-12-16 uses this story for the clause that a method that builds or prepares a technical object states no business act, so an effect that its name leaves out is a finding (ruling on createInvoiceRenderer()). Shipped: design-writer.md (2eeff773), judge-method.md (06fd6d88), verifier.md (cff9dc19) and the naming clause (30893003). Old design writer on the hidden folder, 3 runs, about $1.40: changes-the-model in 3 of 3, so the miss is not reproduced in the writer and step 3.5 is dropped; the sentence ships on the ruling and the book alone.
- 2026-12-16 judges, where the fault shows: the old judges raise the hidden folder of the printer factory in 3 of 12 (step 1.1); the method judge A/B (step 3.1, $0.54) names it in 12 of 12 against 8 of 12 and the clean cancel in 0 and 0, with a gain of uncertain size, since the old arm gave 3 of 12 first and 8 of 12 here; the verifier A/B (step 3.4, $4.16) keeps the true finding in 12 of 12 with both bodies and the 2 forbidden ones in 0 and 0, so the sentence shows no loss and no gain and ships so that the method judge, the verifier and naming.md give 1 rule; the class judge A/B on PackingListPrinterFactory and OrderCancellationService is part of step 3.3.
- 2026-12-16 not shown: the script test of the evidence script (refuse a rejection with evidence the check does not name) has no record in the log, so that part of the verify line stands open; the change map advised against the blanket evidence rule.
- 2026-12-18: release 0.80.0 goes out without a full rerun, on the full eval suite, compare-15 against compare-11 and the replays of each fix at $0, and the release notes say that the one-shot run is the test of 0.81 (ruling of 2026-12-18). The verify line of this story is not met, so it is not closed and moves to epic 0.81, where the jobrunr run is its test. Open: the script test of the evidence script, which the log does not record.
- 2026-12-30: left open. Missing: the script test of the evidence script, and the db-scheduler run with no item of the kind of L6.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.7, by D526 (a).
