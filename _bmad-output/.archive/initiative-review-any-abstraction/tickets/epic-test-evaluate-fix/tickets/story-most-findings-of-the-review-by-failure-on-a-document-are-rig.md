---
id: 60
type: story
title: "Most findings of the review by failure on a document are right"
parent: epic-test-evaluate-fix
covers: [E09-REQ-13, E09-REQ-14, E09-REQ-15, E09-REQ-52]
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [INV-12]
context:
  - plugins/laminar/skills/review/by-failure.md
  - plugins/laminar/skills/review/scripts
after: []
refined: false
hitl: true
risk: high
---

# Most findings of the review by failure on a document are right

## Description

The findings of the review by failure on a document are mostly wrong. This ticket finds why, makes the simple fixes and files the rest.

**Measured on 2 test designs of 1 small system, on 0.80.3.** The review gave 33 findings. 2 readers judged each finding blind and apart from each other. Each found 1 of 33 right, the same 1: document 1, "The hourly check deletes ended loans" (`LD/ruleInTheWrongPart`). Reader 1 said 6 minor and 26 wrong, reader 2 said 8 minor and 24 wrong. The readers also named real flaws that the review did not find.

**Measured in a trial of 2026-12-29.** 23 findings; 1 reader said 6 right, 5 arguable and 12 wrong.

**6 patterns of the wrong findings on the 2 designs:**

| Pattern | Example | Check |
| --- | --- | --- |
| A rejected option is judged as the design | a shared spreadsheet that the design rejects; "2 instances for availability" | `IM/changeInSeveralPlaces`, `IM/decisionInSeveralPlaces` |
| A row of a table of risks or assumptions is read as a failure | "The list is wrong"; "if it is wrong" | `FF/failureToldAsSuccess` |
| A part counts as unnamed, although a heading, a diagram or a table row names it | a mail service, the rules that count days | `UP/detailsAmongParts` |
| The title of the document counts as a missing part | the title names the library that the document designs | `UP/detailsAmongParts` |
| The id of a row is read as a word | W-2 as a tax form | `PF/misleadingName` |
| An action of the owner counts as a second owner | Borrow and the rules of lending | `IM/changeInSeveralPlaces` |

**Limits.** 1 topic, 1 pair of documents, readers of the same model family as the writers. The designs are test texts of no customer.

**Ideas for simple fixes, not tested.** Leave out sections on options, risks and assumptions, or mark their items as not the design, before the checks run. Leave out the title, and never judge an id as a name. Before `UP/detailsAmongParts` says that a part has no name, search the document for it.

## Requirements

- **REQ-01 — Cause:** WHEN the analysis ends, the builder shall name for each of the 6 patterns, and for each other wrong finding, the step that causes it: the reading of the document, the join, a question or a script of a failure.
- **REQ-02 — Simple fix:** WHEN a cause has a simple and fast fix, the builder shall make the fix.
- **REQ-03 — Wrong findings fall:** WHEN the stored runs of both designs are joined again, and both designs are run again, the count of wrong findings shall fall clearly below the counts in the Description.
- **REQ-04 — Right findings stay:** WHEN the same runs are read, the right finding and each minor finding that a fix does not aim at shall still stand.
- **REQ-05 — Planted failures (OKR-1):** WHEN the eval documents run with the fixes, the count of planted failures found shall not fall below the count of the stored run of 0.80.3 on the 25 eval documents.
- **REQ-06 — Other causes:** IF a cause needs more than a simple fix, THEN the builder shall file it as a ticket of its own, with its evidence.
- **REQ-07 — Basis of a rule:** IF a fix adds or changes a rule of the review, THEN the builder shall name the book sentence that the rule rests on, or mark the rule as the review's own.
- **REQ-08 — Eval cases:** WHEN a fix is made for a pattern, an eval case written fresh in an invented shop shall cover the pattern.
- **REQ-09 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.

## Invariants & Boundaries

- Binding invariants: `INV-12` (a go and an estimate before a paid run)
- Must not change: the review of code. Words of the 2 test designs stand in no eval case and no shipped file.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-06 | The stored runs of both designs | A step for each wrong finding; a ticket for each cause with no fix | Read the list against both reports |
| REQ-03, REQ-04 | Stored runs, then a new run of both designs | Fewer wrong findings; the right one stands | Count before and after, each finding judged by a reader who does not know which run it is from |
| REQ-05 | The 25 eval documents | The planted failures found do not fall | Grade of the skill `run-eval`, beside the stored run |

Verify: Done when each cause has its step, the simple fixes are in, the count of wrong findings on the stored runs and on a new run of both test designs is lower than before, the right findings stay, the planted failures found in the eval documents do not fall, and each other cause has a ticket.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- source — a handover with 2 test designs, their reports, the verdicts of 2 blind readers and the raw run folders (local, not published)
- related — _bmad-output/backlog/tickets.toml, entry 257: the grade counts an unnamed part per line, so it hides expected lines that REQ-05 counts
- related — _bmad-output/backlog/tickets.toml, entry 258: an answer of UP3 that names the enclosing heading counts as no detail
- related — story 10.25, the findings on a real design document; stories 10.48 and 10.53, the measures of the checks on the eval documents

- related — epic most-findings-of-a-document-are-right, stories 7.1 to 7.7 of the initiative one-shot (16.1 to 16.7 before 2026-12-30): what these fixes leave
- source — local, not published — .workspace/reports/2026-12-30-why-document-findings-are-wrong.md, 2026-12-30-second-look-at-document-findings.md and 2026-12-30-rerun-of-the-2-designs.md

## Notes

- 2026-12-30: filed on the request of the maintainer.
- Open question: how large a fall of the wrong findings counts as clear?
- Assumption: the baseline of REQ-05 is the stored run of 0.80.3, graded again after the fix of backlog 257 where that fix lands first.
- Built, 2026-12-30, 7 fixes by script: the enclosing name is no missing part; 2 questions of UP no longer confirm each other; "Elsewhere: X" is read as X; the words of an arrow that leaves a state say nothing of its name; an id is no name; Fail Fast gives 1 finding for each source line; 1 sentence that names 2 deciders is a question to the writer.
- Left out: a second question for a group that only UP4 names, because it removes 2 wrong findings on documents and loses 12 of 75 right ones on stored lists of code (D524 ggg). No list of section titles or column words.
- Measured on the stored answers of 28 documents: 207 findings to 189, and planted failures found 75 to 78 of 113.
- Measured on the 2 test designs run again, 1 run each version: 26 findings with the fixes and 32 with 0.80.3, of which 4 and 1 are right; 2 new blind readers.
- Measured with the fixes on the answers of that 0.80.3 run: 32 findings to 24, 8 wrong ones gone and no right or minor one lost.
- Reached in part only: 20 of the 26 findings are still wrong. The goal goes on in epic most-findings-of-a-document-are-right.
- Open, 2026-12-30: the commit of the fixes is not landed, and no eval case of an invented shop covers the patterns (REQ-08).
- 2026-12-30 — done: the 7 fixes landed as c883a118, the notes above hold the counts of the Verify line, and the other causes stand as stories 7.1 to 7.7. The eval cases of REQ-08 moved to epic-most-findings-of-a-document-are-right/story 7.9.
