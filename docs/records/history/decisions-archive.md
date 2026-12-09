# Decisions archive

Decisions that no longer stand as their own rule: retired, replaced or absorbed, kept so that their reason can be found. The live record is `docs/records/decisions.md`. Read the index with `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py --file docs/records/history/decisions-archive.md index`, open an entry with `show ID`, and find entries with `match TEXT`.

## Index

| Id | Status | Title |
|---|---|---|
| D1 | DECIDED / no change | Angles of the review cut by what a reviewer must read |
| D13 | DECIDED / no change | The re-read question is not part of the review |
| D25 | DECIDED / no change | Scoring against the comments of a reviewer |
| D31 | DECIDED / no change | A one-scale-up item is judged only for what the change put into it |
| D143 | DECIDED / no change | The goal of 0 flaky cases in the eval set |
| D145 | DECIDED / no change | No generic move of the limits of a finding into the rules entries |
| D161 | DECIDED / no change | The reverse test is dropped, and the method pilot takes its last variant |
| D167 | DECIDED / no change | The edge-translation evidence of a missing boundary |
| D358 | DECIDED / no change | Team approval by pull request, the decider model as a team rule, the memory files as rules, and the records published |
| D363 | DECIDED / no change | The answers to the open questions of the team-setup migration |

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

## D31 A one-scale-up item is judged only for what the change put into it

- **Status:** DECIDED / no change
- **Idea:** Judge a class that is an item only because the change added a member inside it whole, or only the added member against the whole.
- **Decision:** A scale-up item is no longer judged for the added members only; the judge reads every member and the merge mark decides what is in the change.
- **Why:** An item whose whole cause lies in lines the change did not touch becomes a consideration of existing code, so a narrow reading adds nothing the mark does not.
- **Decided:** 2026-09-21
- **Keywords:** one scale up, added member, merge mark, existing code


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

## D161 The reverse test is dropped, and the method pilot takes its last variant

- **Status:** DECIDED / no change
- **Idea:** Rewrite the method judge body with a reverse test and its whole-from-parts form, in a pilot of variants.
- **Decision:** The reverse test is dropped, and the pilot (rewrite of the bodies without code, evidence conditions inside a rule, a rule inside 1 part, an eval case that keeps its finding) is not continued.
- **Why:** The reverse test found nothing the installed rule did not find, and the pilot variants were corrected and paused with no gain.
- **Decided:** 2026-10-13
- **Keywords:** reverse test, whole-from-parts, method judge, body rewrite, pilot
- **Merged:** D148, D150, D155, D156, D157, D158, D159, D162


---

## D167 The edge-translation evidence of a missing boundary

- **Status:** DECIDED / no change
- **Idea:** Treat fields that an edge fills together from 1 external row as 1 unnamed part, whether or not the outbound call reads them together.
- **Decision:** Edge-translation evidence is no fact of the review; the belonging question of the class judge carries the finding.
- **Why:** Every field of a record mapped from 1 external row travels together, so the fact does not single out a part.
- **Decided:** 2026-10-15
- **Keywords:** edge translation, missing boundary, external row, outbound mapping

---

## D358 Team approval by pull request, the decider model as a team rule, the memory files as rules, and the records published

- **Status:** DECIDED / no change
- **Idea:** Every push waits on the yes of 1 person, and the working rules of that person live in a private profile.
- **Decision:** A pull request with 1 approving review and branch protection on main replace a push on the yes of 1 person; the decider model is a team rule, and the notes of a private profile move into the rules and skills of the repository.
- **Why:** The cut-over landed it: a team needs a review of each change by a second person, and rules kept in 1 person's profile do not reach the sessions of the others.
- **Decided:** 2026-12-07
- **Keywords:** pull request, approving review, branch protection, decider, memory notes

---

## D363 The answers to the open questions of the team-setup migration

- **Status:** DECIDED / no change
- **Idea:** 15 open design questions of the team-setup migration, answered in 1 entry.
- **Decision:** Each answer now stands in the rules files, the skills and the settings: a decider rules day to day and a person keeps the push, the settings, the book and the GitHub setup; published records go to docs/records/; the excluded files are 1 generic line in public text; spending defaults are low; a hook asks before a feature-branch push and blocks every push to main; no attribution trailer.
- **Why:** Each answer keeps a clone working without the data of another person and keeps with a person what costs money or changes the public repository; the slice clause was replaced by D408.
- **Decided:** 2026-12-07
- **Keywords:** team-setup migration, spending defaults, push rule, excluded files, consumer contract
