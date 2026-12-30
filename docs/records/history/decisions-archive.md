# Decisions archive

Decisions that no longer stand as their own rule: retired, replaced or absorbed, kept so that their reason can be found. The live record is `docs/records/decisions.md`. Read the index with `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py --file docs/records/history/decisions-archive.md index`, open an entry with `show ID`, and find entries with `match TEXT`.

## Index

| Id | Status | Title |
|---|---|---|
| D1 | DECIDED / no change | Angles of the review cut by what a reviewer must read |
| D13 | DECIDED / no change | The re-read question is not part of the review |
| D25 | DECIDED / no change | Scoring against the comments of a reviewer |
| D143 | DECIDED / no change | The goal of 0 flaky cases in the eval set |
| D145 | DECIDED / no change | No generic move of the limits of a finding into the rules entries |
| D167 | DECIDED / no change | The edge-translation evidence of a missing boundary |
| D39 | DECIDED / no change | Name length is no rule |
| D40 | DECIDED / no change | A test finding caused by a bad name outside the change is not forbidden |
| D53 | DECIDED / no change | An intermediate variable that repeats the call it holds, and a boolean local, are no finding |
| D169 | DECIDED / no change | No module-scale over-extraction check |
| D181.11 | DECIDED / no change | The current time and a random identifier get no narrow rule |
| D192 | DECIDED / no change | No rule for the lowest level that has all its inputs, and none for an interface that states what belongs in it |
| D265 | DECIDED / no change | The judge Type per Variant ships as it is |
| D304 | DECIDED / no change | No build wrapper binary in the public tree |
| DL-56 | DECIDED / no change | Totals is no accepted plural type name |
| DL-62 | DECIDED / no change | A bare flag of a side effect beside a whole object in a result type stays a class finding |
| D482 | DECIDED / no change | Release 0.80.0 ships on its full eval suite and the replays, with the one-shot run as the test of 0.81 |

## Details

## D1 Angles of the review cut by what a reviewer must read

- **Status:** DECIDED / no change
- **Idea:** Cut the review into angles by what a reviewer must read to confirm a finding, with bands, a fan-out and a book map of angles.
- **Decision:** Retired; the review judges 1 abstraction per judge call, and the angle axis is gone.
- **Why:** 1 judge call per abstraction carries the reasoning with less to read, and angles by code to read added bands and fan-out that no finding needed.
- **Decided:** date not known, retired by a note of 2026-09-23, author ruling
- **Keywords:** angles, bands, fan-out, reviewer reading, judge per abstraction
- **Merged:** D2, D4, D5, D7, D8


---

## D13 The re-read question is not part of the review

- **Status:** DECIDED / no change
- **Idea:** Add a general re-read question to the review as a detection signal.
- **Decision:** Detection question 1, the general re-read signal, is not part of the review.
- **Why:** The ruling lives in the judge bodies, and a general re-read signal names no cognitive failure.
- **Decided:** 2026-09-10
- **Keywords:** re-read question, detection question, general signal


---

## D25 Scoring against the comments of a reviewer

- **Status:** DECIDED / no change
- **Idea:** Score the review by whether a human reviewer's comment counts as a hit.
- **Decision:** The eval suite grades expected and forbidden lines of each case, never reviewer comments; the vocabulary half stands as the rule of 1 word for 1 thing in the prose rules.
- **Why:** A comment is scored by the fix it asks for, which the book may support in several forms, while expected and forbidden lines fix what the review must and must not report.
- **Decided:** 2026-09-10
- **Keywords:** scoring, reviewer comments, expected lines, forbidden lines


---

## D143 The goal of 0 flaky cases in the eval set

- **Status:** DECIDED / no change
- **Idea:** Require every eval case to pass 3 of 3 runs and fix every flaky case by cause.
- **Decision:** A full suite is a smoke test that passes within 3 cases of the last suite, and the gate of a body change is the per-case A/B; a flaky case is not forced to 3 of 3.
- **Why:** Judge variance leaves some cases flaky by nature, and a bar of 0 flaky cases would spend A/Bs on variance instead of on wording.
- **Decided:** 2026-10-12
- **Keywords:** flaky case, suite bar, smoke test, 3 of 3, A/B


---

## D145 No generic move of the limits of a finding into the rules entries

- **Status:** DECIDED / no change
- **Idea:** Move every condition that clears or caps a finding into the rules entry it limits, in 1 generic pass.
- **Decision:** No generic move: each limit is decided on its own or covered by 1 general principle in the body of the verifier, and a procedure the book avoids, such as a count of memory items, stays out of the rules.
- **Why:** The rules of form of the agent bodies decide where each condition stands, and a generic move would put a condition where its reader does not read it.
- **Decided:** 2026-10-13
- **Keywords:** rules entry, limits, conditions, agent body form


---

## D167 The edge-translation evidence of a missing boundary

- **Status:** DECIDED / no change
- **Idea:** Treat fields that an edge fills together from 1 external row as 1 unnamed part, whether or not the outbound call reads them together.
- **Decision:** Edge-translation evidence is no fact of the review; the belonging question of the class judge carries the finding.
- **Why:** Every field of a record mapped from 1 external row travels together, so the fact does not single out a part.
- **Decided:** 2026-10-15
- **Keywords:** edge translation, missing boundary, external row, outbound mapping

---

## D39 Name length is no rule

- **Status:** DECIDED / no change
- **Idea:** A count of letters or words in a name as a finding.
- **Decision:** Name length is no rule of the review, and the variable judge says nothing about it.
- **Why:** A name is judged only by what it predicts, and the book has no rule on name length.
- **Decided:** 2026-09-24
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: names and values, variable judge

---

## D40 A test finding caused by a bad name outside the change is not forbidden

- **Status:** DECIDED / no change
- **Idea:** Forbid a prediction failure on a test whose real cause is a bad name in base code outside the change.
- **Decision:** Such a finding is allowed: it is a real symptom, seen where the judge can see it. A builder method named after its field stays under the builder rule (D151) and gets no extra convention.
- **Why:** Base code outside the change is never judged, so the changed test is the only place where a bad name of base code can show.
- **Decided:** 2026-09-24
- **Keywords:** review: correctness and tests, symptom

---

## D53 An intermediate variable that repeats the call it holds, and a boolean local, are no finding

- **Status:** DECIDED / no change
- **Idea:** Inline a local whose name repeats its getter, or demand one of the 2 names for a boolean local.
- **Decision:** A local whose name repeats the getter it is read from is no finding, because its name predicts what it holds; it is named only in the direction of another finding whose fix leaves it no reason to exist, and a convention on it would need its own eval case. A boolean local named for its condition or for its use, both forms stand, and a rule demanding one over the other is wrong.
- **Why:** A local whose name repeats its getter predicts what it holds, and a rule may judge what a name predicts but never which style the writer chose.
- **Decided:** 2026-09-29
- **Keywords:** review pipeline and output, local, getter, inline
- **Merged:** D336

---

## D169 No module-scale over-extraction check

- **Status:** DECIDED / no change
- **Idea:** A module with few callers is reported as over-extracted.
- **Decision:** The review has no over-extraction check at module scale; a module is judged by whether it hides a design decision of its own, and its number of callers decides nothing.
- **Why:** Whether to keep or fold a module rests on reasons the code does not show, so the number of callers decides nothing.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/design/judge-over-extraction.md
- **Keywords:** review: modules and boundaries, callers count, fold a module
- **Merged:** D178

---

## D181.11 The current time and a random identifier get no narrow rule

- **Status:** DECIDED / no change
- **Idea:** The current time or a new random identifier must come from a source the class receives.
- **Decision:** Neither the code-style skill nor the review holds such a clause; Remove Hidden Dependencies keeps only the book's sentence that the signature cannot show the link.
- **Why:** The book has no rule on injecting the time or a random id, and the choice depends on use and on how the code is tested.
- **Decided:** 2026-10-17
- **Refs:** plugins/laminar/skills/code-style/references/correctness.md
- **Keywords:** hidden dependency, clock

---

## D192 No rule for the lowest level that has all its inputs, and none for an interface that states what belongs in it

- **Status:** DECIDED / no change
- **Idea:** Place a rule at the lowest level that has all its inputs, and judge whether an interface states what belongs in it.
- **Decision:** Neither rule is written. The first waits for an eval on real code that shows it. A generic name such as a product service promises any work with products, so its members are judged by coherence inside, which the class judge already checks, and the fix is a narrower name beside the generic one.
- **Why:** A rule that no design was measured against is taste, and the class judge already judges a generic interface by coherence inside.
- **Decided:** 2026-11-04
- **Keywords:** design skill, rule placement, generic name, class judge

---

## D265 The judge Type per Variant ships as it is

- **Status:** DECIDED / no change
- **Idea:** A judge raise that the verifier always rejects is a defect of the judge body.
- **Decision:** The judge Type per Variant ships with no body change. The ship rule of a judge is the grade after the verify stage. The body is revisited where a real run keeps a control of its class, such as a sealed type with its own data per case, or where its raise rate on its case rises above 2 of 3 runs.
- **Why:** The review is judge, refuter and verifier by design, so a raise the verifier rejects is the pipeline working, and a judge ships on its grade after the verify stage.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/agents/review/design/judge-type-per-variant.md
- **Keywords:** design skill, ship rule, verifier, raise rate

---

## D304 No build wrapper binary in the public tree

- **Status:** DECIDED / no change
- **Idea:** A Java fixture needs a build tool, and a wrapper jar in a base diff would provide it.
- **Decision:** No wrapper jar enters the public tree; the harness puts a cached build tool on the PATH.
- **Why:** A binary in a published tree cannot be read or reviewed, and the harness puts a cached build tool on the PATH.
- **Decided:** 2026-11-16
- **Keywords:** eval method and measurement policy, one-shot measure, wrapper jar

---

## DL-56 Totals is no accepted plural type name

- **Status:** DECIDED / no change
- **Idea:** A plural type name such as Totals is accepted beside Utils as an exception.
- **Decision:** Totals is dropped as an accepted plural type name and Utils stays the 1 exception. A case written new names such a type in the singular; a case taken from the book as printed keeps its names. A note to the book project proposes the same change in the book.
- **Why:** A plural type name predicts a collection, while such a type holds 1 set of values; Utils stays the 1 exception.
- **Decided:** 2026-11-19
- **Refs:** .claude/rules/authority.md
- **Keywords:** code-style, Utils, book note

---

## DL-62 A bare flag of a side effect beside a whole object in a result type stays a class finding

- **Status:** DECIDED / no change
- **Idea:** A clause should let a result type that holds a whole domain object and a bare flag of whether a mail was sent pass the class judge.
- **Decision:** The class judge stays as it is and no clause is added. Both forms are correct code; the better form leaves the whole object out of the answer or names the side effects in a set, so the caller reads whether the sent mails contain the cancel mail. The task of an eval case fixes what the caller must learn and the behavior, never a field of the answer by name or type.
- **Why:** A bare flag beside a whole object makes the answer promise less than it holds, and a judge clause for 1 case would pull other reviews.
- **Decided:** 2026-11-19
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review, class judge, mail sent, sent mails

---

## D482 Release 0.80.0 ships on its full eval suite and the replays, with the one-shot run as the test of 0.81

- **Status:** DECIDED / no change
- **Idea:** Prove release 0.80.0 by a passing fix cycle on a real project before any push, as D456 rules.
- **Decision:** The first fix cycle on 0.80.0 failed its bar, which was written before the run: at most 7 valid open items in the change, at most 2 that escaped every check and at most 5 caught and left open, every valid open item attributed to a ticket, where a wrong finding or one outside the change never counts. It held 20 valid open items, 16 escaped and 4 caught and left open, so that build was not pushed. The work then went in this order: all changes at once with the new eval cases written in parallel, the new evals until stable, the full suite until stable, then a run on the code of the project. A later run held 8 valid open items against the bar of 7, a fail by either reading of caught, and 2 of its items were valid only by the ruling of D481. The ruling is that 0.80.0 is released without a full rerun: the evidence is the full eval suite, a later run against the first, and the $0 replays of each fix; a small design eval tests the input checks at the entries; the evals that later changes touched run again, which are the review cases of the prevention judge, the changed cases and 4 design cases, with a stop of $70; and the release notes say that the one-shot run is the test of 0.81. Story 2.27, the resume of a design run after a usage limit, moves to 0.81, and a run that meets a limit uses the operator workaround: wait for the reset, then resume by a fixed leg template with a script that reads the stored run and prints the next step. An intermediate release such as 0.79.3 stays an open idea. The pushed project skills run on 0.80.0 with no break and 4 degradations, which are the held exit 3 without last-plan, a self-check answer listed twice, the plan cap of 3 and self-check-not-run as a stop; the release goes first and the project commits after it, and contract rows 68, 71 and 88 name 0.80.0 where they named the release after 0.78.0 or 0.77.0. A run counts no weekly limit, because other projects use the same accounts; the dollar stops and the cost reports stay. A release is proven from a local install of its branch before any push, because a push cannot be taken back.
- **Why:** It ordered the work before the release 0.80.0, which is out with 3 later releases. The one-shot run that it leaves to 0.81 belongs to the one-shot epic of D526.
- **Decided:** 2026-12-18
- **Change:** The earlier ruling no longer holds a passing fix cycle on a real project as the proof before the push: the push waits on the evidence above. D456 keeps its bar as the measure of 0.81.
- **Refs:** .claude/skills/move-the-version/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** release 0.80.0, one-shot, fix cycle, bar, full suite, replay, 0.81, usage limit, intermediate release, consumer contract, weekly limit
- **Merged:** D455
