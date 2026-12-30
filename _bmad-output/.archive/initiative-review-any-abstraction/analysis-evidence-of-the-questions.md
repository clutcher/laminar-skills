---
title: "Analysis: the evidence of the questions for the review of any abstraction"
type: analysis
author: bmad-agent-analyst
status: draft
created: 2026-12-25
updated: 2026-12-26
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, plugins/laminar/evals/review/, .claude/skills/run-checklist/tests/abstraction-review/fixtures/, the local reports of section 8]
---

# Analysis: the evidence of the questions for the review of any abstraction

## Table of Contents

- Summary
- Calls made with no person present
- The 44 questions of the engine
- The questions tested earlier that are not in the engine
- 1. How it is measured
- 2. The questions and their exact texts
- 3. The joined forms
- 4. What was tried, and its state
- 5. The questions on a name that misleads
- 6. The plugin against the lab
- 7. What the statements of the plan rest on
- 8. The local reports
- 9. The stored runs behind Fail Fast, Looped I/O, Leaked Details and the closed sets
- 10. The flow of UP, counted with the earlier questions
- 11. The first measure of the flow of UP
- Risks and unknowns

## Summary

This file is the 1 tracked home of what was tested on the questions, up to 2026-12-26. The 2 tables after this summary hold every question, and the sections after them hold the measures. Read it before you write, ask or pay for a question. The reports behind it are local and are not published.

- **On an unnamed part, the best joined form finds 31 of 40 failing lists and reports 3 of 45 clean ones.** It runs mostly on Sonnet. The present engine has 35 and 1. The best form on Haiku alone finds 26, 33 and 29 and reports 4, 5 and 7.
- **In the plugin the same questions find less than in the lab, also with solved examples.** The mean of 3 paid runs is 24.3 found and 2.3 clean reported on Haiku, and 27.0 and 0.3 with mostly Sonnet (section 6).
- **On a name that misleads, no small question of section 5 holds.** The best single one finds 8, 5 and 5 of 34 and reports 8, 9 and 8 of 99 clean names. The categories, the flows and 2 newer questions stand in [analysis-misleading-names.md](analysis-misleading-names.md).
- **All these numbers flatter the questions**, because the questions were built on the same lists. The texts of section 2 have not run on new lists. The later texts of UP1 to UP5 and UP20 ran on 47 new lists: they find more there, and they also report more clean lists ([analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md), section 7).
- **No measured form gives the same results in every run.** For Haiku, 30 of 85 lists change between 3 runs in the lab. In the plugin, 14 of 85 change on Haiku and 6 of 85 with mostly Sonnet.
- **Fast exits save calls and few dollars.** By the stored answers, UP1 first on folders and methods and all questions at once on classes keeps the result, and 1 question left the flow (section 4, *The order of the questions*). Where every question was asked on every list, the exit after UP1 costs 4 of 40 lists and saves no clean one (section 10).
- **The whole skill ran 1 time on 12 unread documents:** 32 of 70 due lines found, 15 of 74 clean lines reported, and 64 findings that no line names. An independent reader calls 1 of these right, 8 arguable and 55 wrong. [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md), section 18, holds the test, the repairs after it and the cost.
- No number here is a ruling. D524 rules the form of the engine, and it is built for release 1.
- **The older flow of UP, with UP1 first, is measured on 120 code lists** (section 11). It finds 42.3 of 46 failing lists and reports 23.3 of 68 clean ones. The corrected texts report 10.7 and find 36.7, and no form is a gain by the rule fixed before.
- **All results on the unnamed part failure, also those after section 11, stand in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md):** the categories of the lists, which question sees which one, and the flows tried.

A score such as 31.0 / 3.0 means failing lists found, of 40, and clean lists reported, of 45. Numbers in brackets are the single runs.

## Calls made with no person present

- Where 2 reports give different numbers, the newest one stands here. Section 7 ends with the numbers that changed.
- A state is *holds*, *fell* or *open*. The state is the reading of this file and no ruling. *Fell* means as tried, on these lists.
- The names of the questions, such as D1, are the names of the local reports. They are no ids of the engine.

## The 44 questions of the engine

State of release 1, 2026-12-26: 36 questions of the 6 failures and 8 that read a text. All are built and run on Haiku with low effort. The exact text of a question stands in its agent file under `plugins/laminar/agents/abstraction-review/`, in the folder `find-abstractions/` or in the folder of its failure under `analyse-abstractions/`, and each file name starts with the id. The flows stand in [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md).

- **Book check** is the reading of each question against the book on 2026-12-26, before any paid call. *Fine* means nothing to change. *Wording* means that a text is proposed. *Ruling* means that a case still waits for a person. *Script* means that the question is right and the script was not.
- The cases on UP and PF are ruled by D521 (bb) and (cc), so there a wording follows from the ruling.
- **3 runs** means 3 readings of the same input. Every run is of December 2026 and on Haiku, where the row names no other model.
- *State and reason* and *Book check* in the tables of UP, PF and IM1 to IM9 are the state before the last rounds. The texts and the joins that ship stand in the agent files and in [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md).

### UP: unnamed part failure

**What ships:** UP1 to UP5 and UP20, all asked at the same time, with the join of D524 (mm). UP1 has the corrected text of round 2 and never reports alone. [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md), section 8, holds its numbers. The table below is older.

Found is of 40 failing lists, clean is of 45 clean lists reported. Both are means of 3 runs in the lab, with the groups of a class cut to 1 list. *Only it* names the lists that no other of the 5 finds in 2 or more runs.

| Id | Question, and names in earlier reports | Book check | Found / clean alone | Only it finds | Shares with | State and reason |
|---|---|---|---|---|---|---|
| UP1 | Which of these inner abstractions are together for the same thing, where that thing is less than Name? R2h; E8 on Sonnet | wording; script: a group that is the whole list must count, not built | 20.0 / 9.0 | 7: `cancelRental`, `registerCustomer`, `RouteGrading`, `broadcast`, `placeOrder`, `service`, `WateringPlan` | UP4 on 7.7 lists, UP3 on 5.0, UP2 on 3.3, UP5 on 1.3 | stays with its present text; the corrected one fell (section 11) |
| UP2 | Is each entry a direct part of what the name of the whole describes, or only a detail of 1 of its parts? F2, second step | wording: a name that says the kind, the 1 entry that says which other thing, an entry that is the whole of its part | 3.7 / 0.3 | none | UP1 on 3.3, UP3 on 2.0 | open: the flow with join B loses no list without it (section 11); in the lab it saw only part of some lists |
| UP3 | Where does each of these belong? PLACE | wording: as UP2, and 2 readings of *where* | 7.7 / 2.0 | 2: `Kiln`, `ToolRental` | UP1 on 5.0, UP2 on 2.0 | stays; the present text reports 15.7 of 68 clean lists alone, the corrected one 7.0 and misses more (section 11) |
| UP4 | Which schema does this list match? Which place in it does each one take? S2n | wording: a name that says the kind, and 2 examples to replace | 11.0 / 1.0 | 3 folders: `loan`, `app`, `payroll` | UP1 on 7.7 | stays; the corrected text holds and is not built (section 11) |
| UP5 | Does the name of one of these only list small steps, or several things joined, so that it names no 1 part of Name? WORDS | wording: 2 things that belong together pass | 2.7 / 0.7 | 1: a method `placeOrder` | UP1 on 1.3 | stays; it finds little, and other questions miss part of it |

- **9 of the 40 failing lists are found by none of the 5 alone in any run:** `OrderPlacementService`, `taxi`, `reminders`, `print`, `utils`, `Order`, `internal`, `wishlist` and `Shipment`. This `Order` is the borderline one with `paidAt` beside the payment transactions.
- In the plugin each question ran only on some kinds of lists, 3 runs: UP1 14.7 / 2.3, UP2 0.7 / 0, UP3 5.0 / 0, UP4 8.0 / 0, UP5 1.3 / 0. UP1 and UP4 were never asked on a class there. On documents they were asked in the final test only.
- Section 10 counts the joins on the lab answers, and section 11 gives the measure of the present and the corrected texts.

### PF: prediction failure

**In the final test** PF finds 9 of 32 due lines and reports 8 clean ones. PF6 gives a finding only where no name leads a reader to the part, and else a question to the writer (D524 oo).

| Id | Question | Book check | Runs | Overlap | State and reason |
|---|---|---|---|---|---|
| PF1 | What does a reader expect of this name, before reading anything else? | fine | with PF2 to PF4: documents and code, 3 runs | first step, gives no finding | stays; the measured words stay by D524 (r) |
| PF2 | What does each statement do to the prediction of the reader? Catalogue PF1 | fine | code, the chain finds 0, 2, 0 of 11 expected lines | chooses what PF3 sees | stays; loses lines, because it reads 1 statement at a time |
| PF3 | Does Name mislead a reader about each statement? | wording, on an event that a business act brings | as PF2 | sees only what PF2 calls wrong, so its own share is unknown | stays; takes most false findings away, and some right ones |
| PF4 | Does this name lead a reader to what stands behind it? | fine | as PF2 | with a vague name only | stays; gives a question to the writer and no finding |
| PF5 | Which of Inner abstractions does Name not describe? | wording: a heading that says a kind of text describes each text of that kind; 1 unused field | stored answers of documents and code, order counted | must agree with PF6 | stays; asked first since D524 (n) |
| PF6 | Under which of Names would a reader look for Inner abstraction? Catalogue PF5 | fine | as PF5 | only on what PF5 gives | stays |

On documents the chain PF1 to PF4 found 28, 25 and 27 of 32 planted lines of the open part. A changed form found 4, 5 and 4 on code, and it stayed out, because it reported about 1 in 6 names on the other half, too many clean ones among them.

### IM: incomplete mental model

**In the final test** IM finds 4 of 8 due lines and reports no clean one. On 6 other unread documents in 3 runs the second check, on data that several change, reports 1 of 9 due results, asks for 4 and misses 4 (D524 pp). IM10 to IM12 came after the measure below.

IM1 to IM9 ran as version 8 on 18 documents, 3 readings, 2,144 calls: 20 of 21 planted lines kept, 1 of 24 clean lines hit, wrong unlisted results down from 18 to 2, results that change between readings down from 39 to 17. The script of the first check changed after that measure. No question ran on code.

| Id | Question | Book check | Overlap | State and reason |
|---|---|---|---|---|
| IM1 | Which other decisions settle the same point as Decision? | wording, with a measure | collects what IM3 judges | stays |
| IM2 | Which checks expect another answer than the decision gives? | script, repaired | IM4 confirms it | stays |
| IM3 | Do these decisions repeat Decision or contradict it? | wording, with a measure | asked from both sides, which must agree | stays; 8 texts were tried |
| IM4 | Which result does Decision give for each of these checks? | fine | confirms IM2 | stays |
| IM5 | What does Decision tell? | fine | takes away options, events and tasks | stays; now asked for the checks and for 1 decision with 2 deciders too |
| IM6 | Can Decision and this other decision both hold? | fine | confirms a contradiction of IM3 | stays |
| IM7 | Who works out the answer in each of these places? | script, repaired; ruling on an entry check beside the object | confirms a repeat of IM3 | stays |
| IM8 | Which writers write the same data? | ruling on records that are only added | chooses what IM9 sees | stays |
| IM9 | Does each writer change the data itself, or does it ask the 1 abstraction that owns the data? | rulings on old and new writers and on 2 jobs of 1 service | decides alone where 1 owner is named | stays |
| IM10 | How long does each writer write the data? | not checked in that round | takes out writers of IM9 that stop, or that write once | built, in release 1 |
| IM11 | In which of the abstractions is the data kept? | not checked in that round | gives the data of the other questions | built, in release 1 |
| IM12 | Does each writer change or remove what another writer wrote, or does it only add lines of its own? | not checked in that round | takes out writers that only add | built, in release 1 |

### FF, LI and LD

They were asked on documents that shaped them, and then in the final test on 12 unread documents, with 1 run.

| Failure | On documents that shaped the questions | Final test: due lines found | Only asked | Clean lines reported | Findings that no line names |
|---|---|---|---|---|---|
| FF | 0.3 of 10 clean lines reported (D524 ii) | 5 of 6 | 1 | 0 | 5, all called wrong |
| LD | 6.7 of 8 found, 0 of 13 clean lines reported (D524 ii) | 6 of 6 | 0 | 3 | 3: 1 right, 2 wrong |
| LI | not given here | 1 of 6 | 4 | 1 | 8, all called wrong |

| Id | Question | What its answer does |
|---|---|---|
| FF1 | Which of Texts say what happens when something goes wrong? | chooses the cases of FF2 |
| FF2 | What does the one who waits for the result get in each of these cases? | sends a normal result to FF3 and nothing to FF4 |
| FF3 | What does the result say in each of these cases? | *what is not so* is a finding; an older value and an empty list are questions to the writer |
| FF4 | Does somebody act in each of these cases as if the failed work was done? | *yes* is a finding |
| LI1 | How many requests does each of Calls make in 1 run of the work? | chooses the calls with 1 for each item |
| LI2 | What does each of Calls reach? | takes out calls that nothing can join |
| LI3 | How many items does the other side take in 1 request? | *not said* makes a question to the writer and no finding |
| LI4 | What does each request do for its item? | an act with its own result makes a question and no finding |
| LD1 | Who works out the answer of Decision? | gives the decider |
| LD2 | What is Who? | only a screen or a part that passes data on goes on |
| LD3 | What does Decision settle? | *a business rule* is a finding; an offered act is a question |
| LD4 | Do people see a way to start the act that Decision allows? | asks the writer about an offered act where nobody works out the condition |

The flows stand in [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md), sections 11 to 13. FF3 and LI3 are other questions than those of the same id before 2026-12-26.

### EA: extract abstractions

These questions read a text and report no failure, so they have no found and clean. The newest measure is 18 documents with 3 readings, in a form that also changed EA4: 830, 828 and 829 of 832 names, 89, 95 and 92 of 113 relations, and 78 of 100 rules the same in all 3 readings.

| Id | Question | Book check | Overlap | State and reason |
|---|---|---|---|---|
| EA1 | What does each column of the table hold? | wording: a requirement column can lose its rules | none | stays |
| EA2 | What does each item of the list start with? | rulings on labels that come back and on numbered steps | none | stays |
| EA3 | Which things do the sentences name? | wording: 1 thing under 2 names | gives the names that EA5 to EA7 see | stays |
| EA4 | Which sentences state a choice of the business? | wording; 4 rulings | EA8 reads 1 sentence again | stays; the least steady one, so EA8 stands behind it |
| EA5 | What do the sentences say that 1 thing does with another? | wording; 3 rulings | none | stays |
| EA6 | What does each sentence say about the things it names? | wording | none | stays |
| EA7 | From which of the names does a reader learn what stands behind them? | wording | none | stays |
| EA8 | Does the sentence state a choice of the business? | the 4 rulings of EA4 | confirms EA4 | stays |

## The questions tested earlier that are not in the engine

159 distinct questions were asked of a model up to 2026-12-26. 28 of them stand in the engine, and these are the other 131. A changed order, definition, example or model is a version of a question and gets no row.

- **Result** is found / clean reported, for run 1, 2 and 3. *3r* means 3 runs, *2r* 2 and *1r* 1. H is Haiku, S is Sonnet. All runs are of December 2026.
- **Sets:** `O` is the older half of the code cases, 44 failing and 76 clean. `P` is 54 failing and 79 clean lines. `85` is the later set, 40 failing and 45 clean. `C154` is 74 failing and 75 clean lists, sorted by category. `inv` is 40 invented lists. `N` is 133 names, 34 failing and 99 clean. On `O`, `P` and `C154` the methods and fields of a class stood in 1 list, which D521 (z) forbids now, so their clean numbers on classes are too high.
- **Book:** *fits* means no contradiction found. *use* means that the question fits and the use of its answer did not. *no* means that it goes against the book.
- **Again** marks a question that is worth another try. Section 10 says which of them add a list beside UP1 to UP5.
- The exact texts stand in the local table `tested-earlier.md` and in the reports of section 8.

### Unnamed part: the principle and the whole list

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| U1 | Does Name follow SLAP, the Single Level of Abstraction Principle? If not, which of its inner abstractions break it? | H on P: bare 20, 19, 20 / 14, 14, 14; with the book sentence 18, 13, 12 / 6, 8, 8; as a sign on folders 5 to 8 of 27 and 0 to 1 of 29; S on inv 14.3 / 3.0; all 3r | fits, a no is a sign by D521 (k) | input (mixed class lists) and join: tried as a finding and never as a second voice on split lists | yes |
| U2 | Are all of these on the same level of abstraction? | H 21 / 46, 20 / 46 1r on P | fits | 1 run, but a *no* on more than half of the clean lists |  |
| U3 | Is each on the level directly below Name? Where does each stand, seen from Name? | H 7 / 8 and 3 / 11 1r on P; 3, 5, 7 / 14, 12, 10 3r on O | fits | question: finds little |  |
| U4 | Do 2 degrees of detail stand in this list, and to which does each one belong? | H 17, 19, 20 / 60, 57, 56 3r on O | use: a small part is no detail | question: read as size, it reports most clean lists |  |
| U5 | Is every one of these a direct part of what Name describes, and none a piece of such a part? | H 0.3, 5.3, 3.7 found on 3 sets with 0 to 0.3 clean; level 0, 5.7, 3.0 with 0, 0, 1.7; 3r | fits | question: quiet and nearly blind; as a veto it also removes 25% of the right ones |  |
| U6 | Does every one have a purpose of its own in Name? | H 1r, stopped | fits | 1 run; close to U5 |  |
| U7 | Is Name the only name that a reader needs to say what these are together? | H 1r, stopped | fits | 1 run; close to U5 |  |
| U8 | Does a reader who knows only Name find exactly the ones that they expect? | H 1r, stopped | use: asks for surprise | question, D519 |  |
| U9 | Are these all of the same sort? Which are of another sort than the rest? | H removes 0 to 2 false pairs a run, 3r | use: a pass by 1 sort hides 2 parts of 1 sort | question: little gain |  |
| U10 | Do these all divide Name in the same way, or do some divide it in another way? | H 2 of 2 in its category / 23, 22, 27 of 75 3r | fits, book chapter 6 "one choice at each step" | question: loud |  |
| U11 | By which 1 choice do these differ, and which follow another one? | H 12 / 24 and 12 / 34 1r on P | fits, D520 | 1 run, but loud |  |
| U12 | What does this list tell: things, facts or steps? | H 3r, sensible sorting; loses the quiet of the flow | fits as a router | join: no gain from choosing by it |  |
| U13 | Is this list technical or business? | H the same on 106 of 125 in 3r; wrong on 3 of the 8 lists it was made for | use: the mix is a sign and no failure, D519 | question |  |
| U14 | Can a reader hold this list as a few things that have a name? | H 0 right details / 0, 2, 0 3r, 10, 11, 7 right lists | fits, it is another failure (compression) | question: names no detail |  |
| U15 | Does the order or the space between these show which go together? | H 0 / 23, 20, 23 3r | fits, compression | input: a list has no spacing |  |
| U16 | Who knows this schema without being told? | H 1r, no grade | fits | 1 run; closes no finding |  |
| U17 | What stands here, which failure is it? The long question, decide-1, decide-2, model-long, D1, N, W, the readings R1 to R4 | S 25, 25 / 6, 5 2r on 49 / 78; S D1 19.0 / 2.3 3r on 85; H 23 / 23 1r and 5.0 / 0.3 3r | 1 wording wrong by D521 (t) | set aside by D521 (u): no large question to a larger model |  |
| U18 | What stands behind the hidden name: name it from its parts | S 5 / 1 against 14 / 0 1r | fits | 1 run, worse than with the name |  |
| U19 | Does the code judge see the other files: arms q, m, p, s of the module judge | S, code judge, folders only | not checked | not a small question |  |

### Unnamed part: questions that look for a group

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| U20 | Does each tell something about Name itself, or do some tell about 1 smaller thing that nothing here names? | H on C154: 11, 13, 13 of the 23 lists of its category and 13, 14, 13 of the other 51, with 1, 3, 3 of 75 clean, 3r. B1 or T2 or N1: 28.3 of 74 / 2.3 of 75 | fits | its bar asked for most of 1 category; mixed class lists; never beside the 5 questions of today | yes |
| U21 | Does 1 of these take several of the others together as 1 thing? | H TAKES 6, 6, 5 / 1, 2, 3 on 85 3r, all folders, no clean class; T2 2 of 4, 0 clean 3r; UP5 on mixed lists 10, 8, 12 / 45, 42, 44 | fits, D521 (a) | input: mixed lists made it loud; it then fell because it finds little alone | yes |
| U22 | Which of these always come together, so that people treat them as 1 whole? | H 15, 14, 16 / 28, 31, 28 3r on O; folders 7, 8, 9 / 2, 2, 2; classes 3 / 19 to 22 | fits, chapter 7 says it in nearly these words | input: mixed class lists carry the noise | yes |
| U23 | Which does a reader remember as 1 part of Name? Which become 1 item in mind? | H names something on 29 of 81 failing folder runs and 0 of 87 clean ones, on methods 19 of 24 and 2 of 36, on classes 55 of 60 and 43 of 114, 3r; K2 15 / 37, K3 20 / 31 1r | fits | join (2 of 3 vote) for folders; input (a field and its method) for classes | yes |
| U24 | Do 2 or more of these, not all, form 1 part beside the others that has no name here? | H E2 20, 20, 19 / 28, 24, 24 3r on O; folders 13, 13, 11 / 3, 3, 2 | fits | covered by UP1; loud on mixed class lists |  |
| U25 | Which do 1 job together that you can name? Which group by purpose or by shape? | H D4 19, 20, 22 / 41, 39, 39; D1 17, 16, 16 / 32, 33, 36 3r | use: things that only share a theme are reported | question: loud on every scale |  |
| U26 | Is each a whole part, or do some only together do 1 smaller job? | H 43% of its category / 6, 6, 6 3r; J2 15 clean 1r | fits | covered by U20, which finds more of the same lists |  |
| U27 | Which are built alike? | H 17, 17, 16 / 36, 37, 35 3r | use: a shared shape is no part | question |  |
| U28 | Are they all of 1 kind, all of different kinds, or are several of 1 kind beside others? | H 88% of its category / 36 to 38 of 75; on things (no steps, no facts) 21 of 24 / 7 of 30, 3r | use: 2 of 1 kind, such as 2 addresses in an order, are clean | question on steps and facts |  |
| U29 | What kind of thing is each of these? | H K2 15, 17, 17 of 39 / 5, 6, 6 of 21 folders 3r; F 11 / 25; KIND 1 / 2, 0 / 4 | fits, D521 (v) | input: the message says class or folder, and Haiku repeats that word; with names only 6, 7, 7 of 8 / 1 of 7 | yes |
| U30 | What is each for a software developer, in 1 technical word? Choose 1 of 5 kinds | H F2 12 / 16, F2n 14 / 18 (folders 10 / 1), K1 14 of 39 / 13 of 21, 1r | fits, D521 (v) | question: only 1 kind of source |  |
| U31 | Which thing of the business is each about? | H 6 / 25 1r | fits | question: 1 run, but the subject repeats Name |  |
| U32 | Put these into groups; into as few groups as you can | H G 14 / 12; O1 12.0 / 7.3 3r; O2 12.3 / 6.7; O5 14.3 / 11.3 (of 20 and 20) | use: "at the same size" is no measure of the book | question: it must make groups |  |
| U33 | Which parts of Name stand here only in pieces? | H gate missed | fits | question; covered by UP2 |  |
| U34 | What 1 new name helps a reader of this list most? | H folders 12, 11, 12 of 27 / 0; classes 13, 14, 10 clean; documents 6, 10, 7 clean 3r; the short *does it help* says yes nearly always | fits | question: 2 judgements in 1 |  |

### Unnamed part: questions on each entry

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| U35 | Is 1 of these only a piece of another one here, or of a part that is not listed here? | H 5, 6 / 2, 4 of 10 and 20, **2 runs**; S 4, 3 / 5, 5; with *not sure* 4, 3, 3 / 2, 4, 4 3r | fits | input: 2 of its 3 repeated clean lists are an act beside its field (`reviews`, `addReview`; `answer`, `reply`), which stand apart today; never 3 runs | yes |
| U36 | Does each belong to what Name describes at all? | H UP1 13, 12, 10 / 37, 37, 41 3r on O; the step says *no* or *not sure* on 40 entries, 35 of them stated details, with 1 clean list touched | fits, it is the question of the book | join: the script used the answer to stop, and D524 (n) then dropped it because no right result was lost | yes |
| U37 | Is each there for Name as a whole, or only for 1 part of Name? | H 12, 11, 15 / 40, 42, 37 3r on O; with an earlier list 23, 17, 21 / 50, 48, 42; inv 6.3 / 4.0 3r | fits | question: Haiku reads the option "1 part of Name" as "this is a part", in 592 of 852 answers, and the option was never repaired | yes |
| U38 | Is each a piece of another one in this list? Does it belong inside another one? | H UP6 7, 7, 6 / 4, 3, 4 3r on O, the quietest of the catalogue; N1 1 of 3 / 0, 0, 0 3r | fits; a thing with its own piece is clean where Name says the kind, D521 (c) | finds little alone; partly covered by UP3 | yes |
| U39 | What is each of these for? | H 5 / 10 to 13 / 11 of 26 documents 3r; V2 on S 21.3 / 7.7 3r, on H 6 / 3 1r; FOR 4 / 6 1r | use: an open purpose turns a detail into a role of the whole | question: 2 wordings of the answer differ on 160 of 162 lists, so nothing can be joined |  |
| U40 | What is each for, and which have the same more specific answer? | H 12, 14, 13 / 10, 11, 7 3r on P | fits | question, as U39 |  |
| U41 | Which work does each do for Name? | H 5, 4, 3 / 0, 1, 1 3r on O | fits | question: quiet, finds little |  |
| U42 | Which does each name say: what it is for, what kind of thing it is, or both? | H 6, 6, 7 / 47, 50, 48 3r | use: a mix is a sign only | question |  |
| U43 | Does each only read, set or change what another one holds? | H 6, 5, 5 / 36, 33, 31 3r | no: it reports a method beside its field | question and input: D521 (z) forbids the comparison |  |
| U44 | Whose is each: of Name itself or of another thing? | H W5 18, 18, 16 / 47, 46, 48 3r; ABOUT 1 / 18 1r; A3 H 4, 4, 4 / 9, 8, 9 and S 6, 7, 6 / 7, 6, 7 3r; classes on split lists S 7.0 / 2.3 | fits, D521 (b) | question on methods; model on classes |  |
| U45 | Do these work with the same things as the others? | H 6, 5, 7 / 24, 20, 18 3r | fits, chapter 7 uses it as a signal for methods | input: the message shows no parameters |  |
| U46 | Does each come to mind when a reader thinks of the parts? Which would a reader not look for under Name? | H UP10 16, 15, 15 / 62, 61, 59 3r; alone in round 7: 18, 14, 17 / 7, 8, 9 on code, 8, 10, 11 / 5, 5, 6 on documents | use: asks for surprise | question, as D519 says for names |  |
| U47 | What does each stay in mind as? | H 19, 20, 17 / 50, 54, 52 3r | fits | question: every small fact becomes a piece |  |
| U48 | What is each of these about? | H 11, 11, 11 of 31 / 4, 4, 3 3r | fits | question: steady, but it carries over groups that no reader needs |  |
| U49 | Under which entry of a table of contents does each stand? | H alone 29, 27, 28 / 36, 35, 31 on code 3r; documents 16 / 6 to 8 | fits | question: loud |  |
| U50 | Which parts does Name promise, and where does each stand among them? | H gates missed 3r | use: what the reader did not guess becomes a detail | question |  |
| U51 | Which are held for something outside Name? | H right in 83% of its reports on the tuning half and 33% on the other | fits | question: did not hold on the second half |  |
| U52 | Which would stay behind if Name moved away? | H part of form f4: code 14, 14, 13 against 7, 5, 6, clean documents 9, 10, 7 | fits | question on documents |  |
| U53 | Which does another name describe more closely than Name? | H gate missed | fits | covered by UP3 |  |
| U54 | Which does a reader of the others not expect? | H finds a cache or an HTTP client every time, loud on the rest | use: surprise | question |  |
| U55 | Which details stand among the parts? What is every part here, and what is only for 1 part? | H 4, 4, 3 of 6 / 2, 5, 5 of 33, other half 2, 2, 3 of 7 / 4, 3, 5 of 39 3r | fits | input: 8 of 12 false reports came from the reading of the text |  |
| U56 | Is the new entry a part, a detail of an entry, a detail of an unnamed part, or from elsewhere? | H N1 3, 3, 2 of 7 / 0, 3, 3 of 16 3r; S 4, 4, 3 / 9, 6, 8 | fits | input: a field beside its method makes part of the noise; only 7 failing lists |  |

### Unnamed part: pairs, and 1 entry alone

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| U57 | How do 2 of the list, or 1 and the others, stand to each other? | H 3r, no better and not steadier; grouping-lab P 1r, *not sure* in 530 of 555 | use: a pair hides how large the other parts are | question, D521 (f) |  |
| U58 | Does Name have this 1 itself, or only through a smaller thing? | H 1 to 3r | use | question: 1 entry without its list |  |
| U59 | What is this 1 something of? | H 1 to 3r | use | question, as U58 |  |
| U60 | Does this 1 say Name itself? Which make Name the thing it is? | H 1 to 3r | fits, D521 (b) | question: no gain |  |
| U61 | To which smaller thing does each belong that a reader does not look for? | H 1 to 3r | use: takes a doubtful first answer as true | join: second step on a loud first one |  |

### Unnamed part: checks of a group that is already named

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| U62 | Put the word of this group in the place of its members. What is the word now? | H keeps 33% of the right and 29% of the wrong groups 3r; confirm-replace 2 of 11 planted removed, 12 of 72 wrong removed | fits | question: a named group is taken as true |  |
| U63 | What is left of these where Name has no such thing? | H removes 9 of 11 and 41 of 72 | use | question |  |
| U64 | Do these stand as large as the rest? | H removes 9 and 47 | no: size is no measure of the book | question |  |
| U65 | Do these belong to Name itself or only to that thing? | H removes 2 and 14; gate missed | fits | question |  |
| U66 | Which sentence would a person say who knows the subject? | H removes 5 and 25 | fits | question |  |
| U67 | Would these fill a section of their own? | H removes 9 and 41 | use: length is no measure | question |  |
| U68 | Is 1 of the rest the same sort of thing as these? | H removes 0 to 7 and 3 to 13 | fits | question |  |
| U69 | How does each group stand to Name? Is it 1 smaller part? What does a reader look for first? | H gates missed | fits | question, as U62 |  |
| U70 | Is the smaller thing Name itself? | H clears the slot case in 3 of 3 against 0 of 3; false results 25 to 21 | fits | covered: the reading rule of UP1 "unless Name already is that word" |  |
| U71 | Does the name say a kind of thing, and is each a thing of that kind? | H 1 step of the first rounds, no number of its own | fits, D521 (c) | not told alone |  |
| U72 | Does another system decide what stands under Name? | H 0 changes in 162 lists 3r | use: it hides a finding, against D524 (m) | ruling |  |
| U73 | Is Name settled in this source or elsewhere? | H removed 8 right folder findings and no wrong one | use, against D524 (m) | ruling |  |
| U74 | Is Name easier to understand with this word? What speaks for it and against it? | S 12 / 0 | fits | question: drops right ones |  |
| U75 | Which of 2 versions of the list names its parts? | S 21.5 / 8.5 | fits | question |  |
| U76 | Does 1 of 3 rules speak against the group? | S 26 / 6 | fits | question |  |
| U77 | Does the word stand well in its place in this list? The list as it stands or with the group? | H 1r on 201 groups: J1 keeps 67% of the right groups and 55% of those on clean lists; J2 prefers the list as it stands | fits | question: the same answer for right and wrong groups |  |
| U78 | With the labels in view, which belong to a smaller thing? | a test fixture of the setup | not checked | not told, no measure found |  |

### Names that mislead

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| N1 | Does each hold what Name says, something needed for it, or something besides it? | H 3, 9, 6 / 26, 27, 23 3r on O; 4 / 6 1r on N | fits | question; covered by PF3 |  |
| N2 | Can a reader who knows only Name say what stands behind it? | H 97% *only roughly* 1r | fits | question: a middle answer that fits all |  |
| N3 | Is something missing that every reader must find behind Name? | H 0 / 26, 26, 18 3r; 26 / 67 1r on N | use: asks for the missing | question |  |
| N4 | Which short name says everything in this list and nothing else? | H 25, 22, 21 right lists, 0 details / 20, 18, 20 3r | fits | question: names no detail |  |
| N5 | Does Name say what the thing is or does, or only its form or value? | H 18, 17, 16 / 39, 43, 48 3r on N | fits | question: loud |  |
| N6 | What does Name promise: to give, to do, or a thing? | H with N7: 2 of 3 failures a run, 0 of 21 clean | fits, chapters 2 and 6 | the 2 questions work; the present ones already find 11 to 12 of 12 such names |  |
| N7 | What does each statement leave changed? | see N6 | fits | see N6 |  |
| N8 | Would the reader be surprised? Does it state something a reader would not expect? | H 45% of the simple pairs failed, 2r | no: a new fact is no failure, D519 | question |  |
| N9 | What would the reader have to know that Name does not say? | H 10 / 10 of 10 / 10 on a small set | no, as N8 | question |  |
| N10 | What does a reader get wrong who knows only Name? | H 26, 24, 21 / 58, 63, 57 3r on N; >keep 21, 21, 16 / 38, 41, 41 | use: it always names something wrong | question; the small set promised 4 of 10 clean and N gave 60 of 99 |  |
| N11 | Does a reader who trusts the name make a mistake? | H 1r: removes 4 of 15 false reports, loses 1 failure | fits | 1 run; covered by PF3 |  |
| N12 | Which statements does Name deny? | H 9 of 14 / 8 | fits | question: a list is easily left empty |  |
| N13 | What would an honest name have to add? | H tuned 13 of 13, no gain on the other half, 27 unlisted against 12 | use: it invites a longer name | question, and input: a type and a key mark stood behind 6 of 11 real findings |  |
| N14 | Would a search for this end at Name? | as N13 | fits | as N13 |  |
| N15 | Does the abstraction change more than Name says? | H 3, 1, 1 failures more, 1 to 2 of 21 clean; change 28 / 73 1r; UNTOLD 4, 3, 3 / 4, 5, 8 3r | fits; naming section 1 of code-style says which effects a business act brings | few such failures are missed today |  |
| N16 | Does each statement take back something that Name says? | H 0, 1, 0 found more | fits | covered by PF2 |  |
| N17 | Which word of Name does each statement make untrue? | H 2, 0, 0 found more / 0, 0, 1 | fits | covered by PF3 |  |
| N18 | What does a reader go without who trusts Name? | H part of N16 and N17 | fits | no gain |  |
| N19 | Is the whole promise kept? | H 4, 2, 4 of 34 and 3, 2, 3 of the 11 / 0, 2, 3 of 99 3r | fits | the quietest question on names; its bar was a whole set of 4 | yes |
| N20 | Is something left out of what goes out, with no word? Does Name say so? | H 15, 16, 15 / 27, 32, 26 3r | fits | question: every filter leaves something out |  |
| N21 | Is the thing that Name says there, or another one? | H 5, 5, 2 / 6, 5, 9 3r; wholes 7 / 11 and 14 / 36 | fits | question on documents; input fault repaired on the way |  |
| N22 | Can Name be the name of what is described? | H in f5: code 4, 5, 4 against 0, 2, 0 of 11, clean 2, 2, 2 | fits | confirming half: about 1 in 6 names, too many clean ones, D519 |  |
| N23 | What is the abstraction that these statements tell of? | first step of N21 and N22 | fits | as N22 |  |
| N24 | Do the statements say what it is, or only something about it? | H lost 2 right names | fits | question |  |
| N25 | Could this name stand on anything? Does Name say a subject, or enough? | H *subject* finds the 1 vague name in 3 of 3, no clean line; OPEN 3, 2, 3 / 6, 5, 6 3r | fits, chapter 2 on the vague name; `in` and `out` are clean by chapter 6 | covered by PF4 |  |
| N26 | How well does Name say what the thing is or does? | H 15, 9, 13 / 24, 21, 22 3r | fits | question: loud |  |
| N27 | What does this do for those who use it, and would they go wrong without knowing it? | H 28, 27, 32 / 67, 65, 63 3r | no: what a reader does not know is no failure | question |  |
| N28 | The long question on names, with and without the rules of the judges | H 11 / 15; with the rules 18 / 5; S 8 / 12 and 25 / 6; 1r | partly narrower than the book | set aside by D521 (u) |  |

### Decisions in 2 places

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| M1 | Which other places answer the same business question? | H on 1 document 0 of 1 planted, 9 false findings and 5 questions 1r | use: a wide question joins 2 different decisions | question; replaced by IM1 |  |
| M2 | Which other decisions would have to change together with this one? | H all 3 planted / 8 and 3 false findings 1r | fits, chapter 5 "does the decision I am changing live in any other place?" | 1 run; replaced by IM1 with IM3 |  |
| M3 | Which rule does this check try out? | H lost the planted check in 3 of 3 | fits | question: Haiku writes the rule that the check would need |  |
| M4 | Which statements of a sentence each settle a point of their own? | H steady splitting; IM1 then adds 3 right, 2 arguable, 19 wrong | fits | join: 2 pieces of 1 sentence were compared with each other |  |
| M5 | Which choices could people change one without the other? | H tuning only | fits | as M4 |  |
| M6 | Which sentences settle several points that have nothing to do with each other? | H 117 of 117 pieces | fits | as M4, D523 (l) |  |

### Reading a text

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| R1 | Which sentences hold a value or a condition that things must keep to? | H same in 3 readings 77%, 167 right, 50 wrong | not a question of the book | question |  |
| R2 | Which sentences only tell the reader something? | H 68%, 133 right, 55 wrong | same | question |  |
| R3 | Which sentences give a rule that holds each time? | H 78%, 165 right, 69 wrong | same | question |  |
| R4 | Which sentences settle something that people had to agree on? | H 80% to 84%, 167 and 164 right, 73 and 139 wrong | same | question: steadier and more wrong |  |
| R5 | What would make the sentence untrue? | H tuning only, no number of its own in the report | same | not told |  |
| R6 | Which sentences only try something out? | H used in all forms, then joined into EA4 | same | covered by EA4 |  |

### Other failures: leaked details, needless boundaries, working memory

| Id | Question | Result | Book | Why it is not in the engine | Again |
|---|---|---|---|---|---|
| X1 | What does Name spare the person who uses it? (EN1) For: leaked details | the same answer on all 125 | fits | question: tells nothing apart |  |
| X2 | Must somebody outside know each to use Name rightly? (EN2) For: leaked details | no grade | fits | 1 run, no cases |  |
| X3 | Do those outside need each to work with Name? (EN4, V2) For: leaked details | looks right on most classes | fits | 1 run, no cases |  |
| X4 | What must change outside when the inside changes? (EN5) For: leaked details | no grade | fits | input: no callers shown |  |
| X5 | How much does Name use of each thing that it asks for? (EN6) For: wide parameter | no grade | fits, chapter 7 | 1 run, no cases |  |
| X6 | Does somebody outside reach each without going through Name? (EN7) For: leaked details | no grade | fits | input: no callers shown |  |
| X7 | Does the reader learn anything that Name did not say already? (B1 of the catalogue) For: needless boundary | yes on 96% | fits | question |  |
| X8 | Is Name 1 whole, or a piece that means something only beside its neighbors? (B2) For: needless boundary | no grade | fits | 1 run, no cases |  |
| X9 | Can a reader understand each without opening another one? (B3) For: needless boundary | no grade | fits | 1 run, no cases |  |
| X10 | How many answers does the hidden choice have here? (B4) For: needless boundary | no grade | fits | 1 run, no cases |  |
| X11 | Must a person think of each of these at the same moment? (O1) For: working memory overload | no grade | fits | 1 run, no cases |  |
| X12 | How many open constructs are open at the deepest place? (O2, 3 forms) For: working memory overload | no grade | fits | a script can count it |  |
| X13 | What does Name hide, and does it leak? (P2, in words on encapsulation) For: leaked details | S 10 lines only, 1r | fits | too few lines |  |

## 1. How it is measured

### The working set

- **85 lists: 40 failing and 45 clean.** They come from the tuning half of the code eval cases in `plugins/laminar/evals/review/`. Each list is an abstraction with 3 or more inner abstractions. 2 borderline cases are left out.

| | Failing | Clean |
|---|---|---|
| Folders | 22 | 8 |
| Classes | 12 | 28 |
| Methods | 6 | 9 |
| All | 40 | 45 |

- In 9 of the 40 failing lists the stated failure is 1 single detail. The other 31 have 2 or more details of the same unnamed part.
- **Found** means that 1 reported group holds exactly the stated details. This is the strict grade, and all numbers here use it. A looser grade, *right place*, adds 1 to 3 lists for most forms.
- **A clean list is reported** when the form names at least 1 group on it.
- **In the plugin 80 of the 85 lists are asked.** The other 5 have fewer than 2 public members in a list. 1 of them is a failing list, so the plugin can find at most 39.
- A blind reader, also a model, called 22 of 55 wrong groups on failing lists good, and 1 of 39 on clean lists. So the strict grade is hard on failing lists and fair on clean ones.

### The lab and the plugin

- **The lab** is a test outside the engine: 1 call with 1 question at the end of the message, at low effort, with no tools. **The plugin** is the real skill `abstraction-review`, where the question stands in the agent file and the message holds only the text under review.
- Every number is a number of the lab, except where the text says plugin.

### The yardstick

- The present engine, which is the skill `review`, has **35 / 1**: 21 of 22 folders, 11 of 12 classes, 3 of 6 methods, and 8 of the 9 single details.
- Older texts say 26 / 1. This was run 1 with a grade that did not read the findings on methods and missed 3 folders. The same run has 30 / 1 with the repaired grade.
- **Limits of the 35 / 1:** it is 1 run for each list, and it joins the results of 3 texts and 2 models. No method was judged by the text of today. 27 of the 28 clean classes were never judged by the text of today. 1 reader graded the methods by hand. The judges were tuned on these cases.
- It costs $2.19 and 715 seconds for 50 abstractions, without the refuter and the verifier. Its judges also look for other failures, so the prices are not for the same work.
- On the 120 lists of section 11 the same review reports 43 of 46 failing lists, 39 with the right details, and 2 of 68 clean ones, with its limits in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md).
- A fresh yardstick would cost about $2.50 for 1 run on the 85 lists. This is an estimate.

### The noise between runs

- 1 failing list is 2.5 points of 100. A gain of 1 to 3 lists says nothing. A gain is real from about 6 lists won net, compared list by list over the majority of 3 runs.
- 31 of 40 means a true share between 62 and 89 of 100. 3 of 45 means between 1 and 18 of 100. 0 of 8 clean folders still allows about 1 of 3.
- The same text of D1 gave 14, 11 and 8 found lists in 3 runs.
- Lists that change between 3 runs: 8 of 85 for D1 with its new answer line, 14 of 85 with the old one, and 30 of 85 for the joined form on Haiku.
- Half of these lists fail, and in real code far fewer do. If 5 of 100 abstractions fail, about 4 of 10 reports of the best joined form are right, and about 7 of 10 of the present engine. This is a calculation and no measure.

### The questions were built on these lists

- The texts, the examples and the choice of the joined forms were all made after the answers on these lists were read. The best of up to 1,563 joins was taken, which alone flatters by about 2 found lists and 1 or 2 clean ones.
- The confirming half is closed. The present judges find 42 of its 60 lines on an unnamed part and report 1 of 114 clean lines there. Of the questions of section 2, none has run on it. Only story 10.40 opens it.
- Lists that a model invented decide nothing. A form that was good there was often bad on the 85 lists.

## 2. The questions and their exact texts

`Name` or `{name}` stands for the name of the abstraction. All run at low effort. Where a question also has an agent file for the plugin, the words of that file differ a little; section 6 says how.

### D1, direct part (Sonnet, every list)

```text
Is each of these a direct part of {name}?
First say "all direct parts", "some are not" or "not sure". For each number that is not a direct part, say what it is a detail of, here or not, or which other thing it belongs to. Use the same words for the same thing. Leave out the direct parts.
```

- System line: `Answer in JSON.` The message holds the names and then the source.
- Result, 3 runs: **19.0 / 2.3** (19, 20, 18 / 3, 2, 2). Folders 5.0 / 0.3, classes 10.3 / 2.0, methods 3.7 / 0. It finds 5.3 of the 9 single details.
- With the old system line `Answer fast, with 1 line of JSON and nothing else.`: 11.0 / 0.7, 3 runs. On Haiku it finds only 1 to 6 lists.
- State: holds on Sonnet. In the plugin, alone: 16 found, 1 run.

### E8, grouping with 8 solved examples (Sonnet, folders and methods)

```text
Which of these are together for the same thing, where that thing is less than Name? Leave out one that is itself that thing. First say whether any of these are together in this way: "none" or "some". Then the names of the groups: name of that thing, or "none" where there is no group. Then for each number, "alone", or the letter of its group.
```

- The message holds only the names. The 8 examples are lists of everyday things and invented code, with their right answers.
- Result on all lists, 3 runs: 15.7 / 6.3 (16, 16, 15 / 6, 7, 6). Folders **5.7 / 0**, methods **4.0 / 0.7**, classes 6.0 / 5.7. So it is not asked on classes.
- State: holds on folders and methods. In the plugin it keeps its result.

### S2n, schema (Haiku, folders)

```text
Schema: a structure a reader already knows and recognizes without effort, such as the layers of software or a known pattern. It tells which parts to expect.
Which schema does this list match? Which place in it does each one take? Use the same word for the same place.
```

- A script reports the entries that take the same place beside other places.
- Result, 3 runs: **9.0 of 22 folders** (8, 9, 10) and 0 of 8 clean ones.
- The words *such as the layers of software* are a hint, because many failing folders of the set hold layers. On other folders the result can fall.
- State: holds on folders. In the plugin it found 5, and 4 solved examples bring it back (section 6).

### PLACE, where each entry belongs (Haiku)

```text
Where does each of these belong? Write "here" for a direct part of {name}. Write the number of another entry if it belongs inside that entry. Else name the other place.
```

- Result, 3 runs: Haiku 7.7 / 2.0 (9, 8, 6 / 3, 3, 0), and Sonnet 10.7 / 5.0 (11, 12, 9 / 4, 6, 5). Most finds are classes: 5.0 / 0.3 on Haiku.
- State: holds as 1 part of the joined form on Haiku. In the plugin it found 4 where the lab has 6 to 8.

### WORDS, a name that lists steps (Haiku)

```text
Does the name of one of these only list small steps, or several things joined, so that it names no 1 part of {name}? Give the numbers of such entries, or an empty list.
```

- Result, 3 runs: 2.7 / 0.7 (3, 3, 2 / 0, 0, 2). It finds 2 methods with a single detail that nearly no other question finds.
- 1 of the 2 has the word *join* in its name, so the word *joined* of the question may be a hint.
- State: holds, and small. In the plugin it needs solved examples to stay quiet.

### R2h, grouping with the reading rules and 8 solved examples (Haiku, folders and methods)

```text
Which of these are together for the same thing, where that thing is less than Name?
Hold each entry against Name, with the others in view. It is a part of Name, or it is only for 1 of its parts. Entries for the same part, or of the same kind beside other kinds, belong under a word of their own, unless Name already is that word. 1 entry alone can be such a detail, also of another entry. The 1 entry that only says which other thing Name is tied to is a part. Where an answer only repeats Name, ask again inside it.
Leave out one that is itself that thing. A group can hold 1 entry.
```

- It first says *none*, *some* or *not sure* for the whole list.
- Result, 3 runs: folders **11.0 / 0**, methods 4.3 / 3.3, classes 3.3 / 13.7. So it is not asked on classes.
- State: holds on folders. Its class numbers come from lists that mix methods and fields.

### F2, belongs and then direct part (Haiku, classes)

2 calls. The second one asks only the entries that belong.

```text
Does each entry belong to what the name of the whole describes at all?
It belongs when it is a piece of that whole, or something that the whole needs or does. A small detail belongs too: a pillow belongs to a home.
It does not belong when it is about something else, so a reader would look for it under another name: a train timetable does not belong to a home.
```

```text
Is each entry a direct part of what the name of the whole describes, or only a detail of 1 of its parts?
A direct part is a piece that a reader names when asked what the whole is made of, or what is done in it.
A detail is a piece of only 1 such part, and a reader meets it only after opening that part: a pillow in a home is a detail of the bedroom, also when the list does not name the bedroom.
Judge by what the entry belongs to, never by its size: the number on the door is small, and it is a direct part of the home.
```

- Both allow *not sure*, and each has 2 solved examples.
- Result on classes, 3 runs: **4.3 / 0** on 2 lists for each class.
- State: holds on classes as 1 part of the joined form on Haiku.

### Questions worth keeping, in no setup

| Question | Exact text | Result | State |
|---|---|---|---|
| P1, single level of abstraction by name (Sonnet) | By the single level of abstraction, everything inside {name} is a part of what the name describes, and nothing is a detail of one of those parts. Does {name} follow it? First say "follows", "breaks" or "not sure". For each number that breaks it, say of which part it is a detail. Use the same words for the same part. Leave out the others. | 14.3 / 3.0 (13, 15, 15 / 3, 4, 2), 3 runs. With the new answer line 18 / 8, 1 run. On Haiku 11 / 12, 1 run | open, behind D1 |
| V2, purpose of each entry (Sonnet) | Is each of these a direct part of {name}? For each number, first say in at most 6 words what it is for. Then give 1 verdict: "direct part", "detail of" and what it is a detail of, here or not, or "belongs elsewhere" and which other thing it belongs to. Use the same words for the same thing. | 21.3 / 7.7 (21, 21, 22 / 8, 6, 9), 3 runs. 7.0 of the 9 single details. On Haiku 6 / 3, 1 run | fell on clean lists, open with a check behind it |
| TAKES, 1 entry that works on others (Haiku) | Does one of these take several of the others together as 1 thing: does it pick among them, hold them or work on all of them? Give its number, their numbers, and what they all are to it. If none does, write null and no numbers. | 5.7 / 2.0 (6, 6, 5 / 1, 2, 3), 3 runs, all found lists are folders | open: beside the best joined form it gives 32.7 / 3.7, counted after the runs |

### Where the exact texts of the plugin form stand

- Haiku: `.claude/skills/run-checklist/tests/abstraction-review/fixtures/setup-up1-on-haiku/`, with `UP1.mjs` and 1 agent file for each question under `agents/`. R2h is `which-are-together-by-the-reading`, S2n is `which-schema-the-list-matches`, PLACE is `where-each-belongs`, WORDS is `which-names-only-list-steps`, F2 is `whether-each-belongs` and `whether-each-is-a-direct-part`.
- Mostly Sonnet: `.claude/skills/run-checklist/tests/abstraction-review/fixtures/setup-up1-on-sonnet/`. D1 is `which-are-no-direct-part`, E8 is `which-are-together-for-the-same-thing`, S2n is `which-schema-the-list-matches`.
- These files also hold every solved example. They belong to story 10.30.

## 3. The joined forms

| Form | What it asks | Found | Clean reported | Runs | For 50 abstractions |
|---|---|---|---|---|---|
| Present engine | the judges of the skill `review` | 35 | 1 | 1, joined from 3 texts | $2.19, 715 s |
| Mostly Sonnet, the best form | D1 on every list, E8 on folders and methods, S2n on folders | **31.0** (31, 32, 30) | **3.0** (3, 3, 3) | 3 | $0.31 measured, $0.61 with an empty cache, 74 s |
| The same with D1 on classes only | D1 on classes, E8 on folders and methods, S2n on folders | 27.0 | 2.7 | 3 | not measured |
| The same with the old answer line of D1 | as the best form | 26.0 | 1.3 | 3 | not taken |
| Haiku alone, 1 run counts | folders: R2h, S2n, PLACE. Classes: PLACE, WORDS, F2. Methods: R2h, WORDS | 26, 33, 29 | 4, 5, 7 | 3 | $0.03 |
| Haiku alone, reported in 2 of 3 runs | the same | 29 | 3 | the same 3 | 3 times the calls |
| Haiku alone, reported in 3 of 3 runs | the same | 22 | 0 | the same 3 | 3 times the calls |
| Haiku alone, asked again only where run 1 reports | the same | 26 | 2 | the same 3 | $0.06 |

- **The best form was joined from stored answers.** It was never asked as 1 engine in the lab.
- Against the present engine it wins 3 failing lists and loses 8 (p 0.23). So *near the engine* stands, and *as good as the engine* is not shown.
- By kind it finds 16.7 of 22 folders, 10.3 of 12 classes and 4.0 of 6 methods, and 5.3 of the 9 single details.
- **D1 must run on every list.** The form with D1 on classes only is another form and has 27.0 / 2.7.
- Short clean folders with 1 or 2 entries, which are not in the 85: Haiku alone reports 2 of 23 in 1 run, and 0 where 3 of 3 runs must agree.

## 4. What was tried, and its state

The numbers are found of 40 and clean reported of 45. The oldest rows, which are the examples on Haiku, *not sure*, the reasons and the 8 lists in 1 call, count found of 42, because the 2 borderline cases stood in the set then.

### Order, repeats and further calls

| What | Result | Runs | State | What opens it again |
|---|---|---|---|---|
| Flow of 3 questions on Haiku: belongs, direct part, same level | 16.3 / 10.0 (18, 16, 15 / 9, 9, 12) | 3 | fell | without step 3 on classes, and with *not sure* read as a sign, the stored answers give 20.7 / 2.3. This was found after the runs and needs new runs |
| Repeats of the Haiku form | 2 of 3: 29 / 3. 3 of 3: 22 / 0 | 3 | holds as a count, not planned | the maintainer does not like repeats, D501 allows no vote, and D524 (k) rules 1 time. A ruling opens it |
| Repeats of a Sonnet form | an older joined form, 2 of 3: 25 / 2 at 3 times the price. V2, 2 of 3: 22 / 8 | 3 | fell | nothing seen |
| Deciding agent that reads all answers, on 127 lines with 49 failing and 78 clean | best is Sonnet with no answers at all: 25, 25 / 6, 5. With the answers it finds 13 where it finds 20 without. Haiku 17, 16 / 16, 15. The bar was 29 / 6 | 1 to 2 | fell | another input than the answers of small questions |
| Check of a finding: reasons for and against | 32 / 13 before it. Sonnet 12 / 0, Haiku 9 / 0 | 1 | fell, drops most right ones | nothing seen |
| Check of a finding: compare the list with and without the new name | Sonnet 21.5 / 8.5, Haiku 20.0 / 8.3 | 2 and 3 | fell | nothing seen |
| Check of a finding: the refuter of the present engine | 32 / 13 becomes 27 / 0. It drops 20 of 100 right findings, and the bar allowed 10. $1.73 with its first step for 50 abstractions | 1 | open | 3 runs, and a first step that finds more |
| Check of a finding: small question with 3 rules | Sonnet low 26 / 6, medium 29 / 8, Haiku 22 / 10 | 1 | fell | nothing seen |
| Ask only whether the list is clean | 3 to 4 of 42 failing lists found | 1 to 3 | fell | nothing seen |
| 1 specialist for each category of failure, 2 quiet ones must agree | 14, 13, 8 of 42 found and 1, 0, 0 clean | 3 | fell, finds too little | nothing seen |
| 8 lists in 1 call, on Haiku | 9.7 / 9.3 (9, 12, 8 / 13, 6, 9), where 1 list for each call gives 9 / 20 in 1 run. It finds too little in both forms | 3 | fell | a form that finds more with 1 list for each call |

### The order of the questions, counted on the stored answers

This count called no model. It reads the 3 full runs of Haiku alone in the plugin (section 6): 85 cases of the tuning half, which are 30 folders, 40 classes and 15 methods. The ids are those of D524 (n): UP1 is R2h, UP2 is the second question of F2, UP3 is PLACE, UP4 is S2n and UP5 is WORDS. *The question that left* is the first question of F2, whether each entry belongs at all.

| Form | Calls | Mean stages | Found of 40 | Clean reported of 45 |
|---|---|---|---|---|
| All questions of the kind at once, as run | 260 | 1.42 | 24.3 (23, 26, 24) | 2.3 |
| UP1 first on folders and methods, then the rest at once; all at once on classes | 230.0 | 1.76 | 24.0 (23, 26, 23) | 2.3 |
| The same without the question that left | 195 | not counted | 24.0 | 2.3 |
| Best full order, 1 question after the other | 209.7 | 2.59 | 23.7 (23, 25, 23) | 2.3 |
| The shorter chain, without UP3 | 141.0 | 1.76 | 20.3 (19, 22, 20) | 2.3 |

- **The row with 195 calls is a sum and no run.** It is 230 less the 35 calls of the question that left. That question was counted out against all questions at once, and on classes both forms ask all at once, so the sum holds. By kind: 67.3 calls and 14.3 found on folders, 22.7 and 6.0 on methods, 105 and 3.7 on classes.
- **It is not the ruled flow.** D524 (n) asks UP1 first on every abstraction and then the other 4. In these runs UP1 and UP4 were never asked on classes, UP4 not on methods, UP5 not on folders, UP3 not on methods, and UP2 only on classes. No question was asked on a generic list or a document.
- **The question that left costs nothing where UP3 stays.** Without it, 0 right findings are lost in each run and no clean list changes. As a bar for UP2, 2 or more details in place of 1 loses 0.3.
- **UP2 was asked only on the entries that the left question gave.** On 6, 5 and 5 of the 35 class lists that was not the whole list.
- **The shorter chain loses on classes:** 0.7 found there in place of 3.7.
- **Silence of 1 question is no sign of a clean list**, so a stop is safe only on a finding. A stop on UP1 takes each wrong report of UP1 as it is. Every clean list reported here comes from UP1, on methods. The class numbers of R2h in section 2 are a warning for UP1 on classes.
- **A finding that names an entry in 2 parts:** 3, 5 and 3 right findings where all questions are asked at once, and 0 where the check stops at the first question that finds something. No rule that joins such parts is measured.
- The most that an earlier stop can save is $0.036 of $0.079 for a run on the 85 cases, and each stage more takes time.
- The orders were chosen and scored on the same cases, so a difference of 1 case is noise.

**The place of each inner abstraction (PF5 and PF6).** The present check asks both at once. With PF5 first and PF6 only for the inner abstractions that PF5 gives, the stored answers give the same findings with fewer calls: 326 in place of 1050 on documents, 135 in place of 585 on code of the tuning half, and 152 in place of 687 in a confirming run. The price is 1 more stage. 1 thing changes: a missing placement answer on an inner abstraction that PF5 does not give no longer leaves the check not judged.

### The text of the question and its place

| What | Result | Runs | State | What opens it again |
|---|---|---|---|---|
| Solved examples on Sonnet | E8 as in section 2. On invented lists the clean lists reported fall from 11.7 to 0.3. D1 gains nothing | 1 to 3 | holds for the grouping question | |
| Solved examples on Haiku, grouping question | 15.0 / 13.3 | 3 | fell in the lab | in the plugin they bring S2n back (section 6) |
| Answer line of D1 | *Answer fast* 11.3 / 0.5, without *fast* 12 / 0, *Answer in JSON.* 19.0 / 2.3. The last one wins 10 lists and loses 0 (p 0.002) | 4, 1, 3 | holds for D1 | |
| The same answer line on other questions | E8 wins 3 lists net, P1 wins 3 and reports 3 more clean ones, PLACE loses 2 | 1 | open | 3 runs of E8 and P1 |
| *Answer fast is most of the problem* | *fast* alone costs nothing. *1 line of JSON and nothing else* costs the answers | 1 to 3 | fell | |
| Place of the question: agent file before the list, or after the list | S2n on 20 folders: 3.7 before the list, 7.0 when repeated after it, 6.3 with the word order of the lab, **8.0 with 4 solved examples** | 3 | holds: examples and not a move | `.claude/rules/review-scripts.md`, section 1, allows no instruction in a message |
| The rules of our reading in the question, on Sonnet | 24.7 / 15.7 and 21.7 / 9.7. Folders 12.0 / 0. Classes report 14.3 of 28 clean ones | 3 | fell on classes, holds on folders | the class numbers come from mixed lists. Ask again on 2 lists |
| The principle in 1 sentence, on Sonnet | 24 / 10, and 18 / 3 with *not sure* | 1 | open | 3 runs |
| Definition or book text in the question, on Haiku | no gain | 1 to 3 | fell | |
| *Not sure* as an answer, on Haiku | the grouping question stays at 16.0 / 15.7 | 3 | fell as a cure for Haiku | it still helps as a sign in the flow above |
| The single level of abstraction asked directly, on Haiku | on another set of 54 failing and 79 clean lines: bare 20, 19, 20 found and 14 clean reported in each run. With the sentence of the book 18, 13, 12 and 6, 8, 8 | 3 | fell on Haiku | |
| The same on Sonnet, P1 | 14.3 / 3.0 | 3 | open, behind D1 | P1 with the new answer line in 3 runs |
| Reasons before the answer | 11 / 12 | 1 | fell on Haiku | V2 is the same idea on Sonnet |

### The model and the input

| What | Result | Runs | State | What opens it again |
|---|---|---|---|---|
| Sonnet against Haiku, same text of D1 | found 15 against 6 with names, 14 against 4 with the inside, 13 against 1 with the source | 1 | holds for D1 | |
| Whole joined form, Sonnet against Haiku | 31.0 / 3.0 against 29.3 / 5.3 in the lab, and 27.0 / 0.3 against 24.3 / 2.3 in the plugin (section 6) | 3 | open: in the lab the found lists are near, the clean ones and the changes are not. In the plugin the difference is not settled | OQ-26 asks which gain is large enough |
| Larger effort | tried on 16 invented lists, no arm passed. Medium for the deciding agent gave no gain | 1 to 2 | open | a test of D1 at medium effort on the 85 lists |
| 2 lists for a class, methods and fields apart (D521 z) | clean lists reported fall: E8 on classes 5.7 to 2, D1 with names 5 to 2.3. No more failing lists are found | 3 | holds | |
| Choice of the questions by kind: folder, class, method | by kind 31.0 / 3.0, every question on every list 31.3 / 12.7. In 400 random halves the choice by kind was better in 392 | 3 | holds on code | D521 (y) asks for a choice by what the list holds. On code a script makes the same split |
| Choice by a model that sorts into things, facts and steps | 26.7 / 4.7 against 27.3 / 1.3 by kind, both with the old D1 | 3 | fell on code | a source with no folder, class or method |
| Hidden name | 5 found against 14 with the name, Sonnet | 1 | fell | measured with the old answer line |
| More input for D1 | names 15 / 5, inside 14 / 0, source 13 / 0 | 1 | open | the runs had the old answer line. Names alone with the new line were never asked |
| Shape of the text: JSON, outline, tree, tags | no difference beyond the noise | 1 to 3 | fell | |
| Folder in which the call starts | no effect in 261 calls | 3 | fell | |
| Signals of a script, such as role words in the names | the same 8 folders as S2n. The use of fields finds 0 of 12 classes | none, no model | fell | D504 allows no such list of words |
| The new entry of a change, on 7 failing and 16 clean lists | Sonnet found 4, 4, 3 and reported 9, 6, 8. Haiku found 3, 3, 2 and reported 0, 3, 3 | 3 | open | only 13 of the 85 lists have old and new entries. It needs more lists |
| Encapsulation asked directly | the evals hold only 10 lines, so there is no rate | | open | story 10.38 |

- **Not tested at all:** any joined form on the confirming half, any question of section 2 on generic lists or on documents, D1 on names with the new answer line, and D1 at a higher effort.

## 5. The questions on a name that misleads

The later results stand in [analysis-misleading-names.md](analysis-misleading-names.md).

- **The set:** 34 misleading and 99 clean names of the tuning half. The questions of section 2 do not apply here.
- **Only 11 of the 34 names make a reader predict something false.** 7 more say too little to predict anything, and the others break another rule on names.
- For 17 of the 34 the message did not hold what makes the name wrong, such as the body of a class or a test.

| Form | Found of 34 | Of the 11 | Clean reported of 99 | Runs | State |
|---|---|---|---|---|---|
| Lab question *PF1* on the whole source, Haiku | 8, 5, 5 | not counted | 8, 9, 8 | 3 | fell |
| Best join, where 2 of 3 small questions agree, Haiku | 12, 6, 8 | not counted | 7, 9, 6 | 3 | fell |
| 4 small questions with definition and examples, Haiku | 13, 10, 11 | 8, 7, 6 | 13, 15, 24 | 3 | fell |
| Full rules of the present judges on names, Haiku | 18, 13, 15 | 9, 6, 6 | 4, 6, 7 | 3 | fell, by the clean names |
| The same rules on Sonnet | 25 | not counted | 6 | 1 | open |
| 1 long question without these rules, Sonnet | 8 | not counted | 12 | 1 | fell |
| Present judges with their whole pipeline, stored | 18 of 24, and 32 of 34 by the newest results | not counted | 0 of 88, and 0 of 98 by the newest results | 1 | the yardstick here; 18 of 24 is too low, because 10 failing names had no result in that run |

- **The text of the lab question PF1:** *A reader knows only Name and has an expectation. What does the thing behind Name do to it? Say 1 of these: "expected", "new, and the expectation stays true", "against the expectation".* It is a question of the lab and not the check PF1 of the plugin.
- **The 3 questions of the best join:** the one above. Then *How well does Name say what the thing behind it is or does? More detail behind Name is normal. Say 1 of these: "it says what the thing is or does", "the thing also does another job", "the thing is something else", "the name says too little to expect anything".* Then *Is anything that comes in here left out of what goes out, with no word to the one who asked? First say "nothing" or "something". Then what is left out, in at most 12 words, or "none".*, and where something is left out, *Does Name say that some are left out, or which ones stay?*
- **The questions of the plugin** stand in `plugins/laminar/agents/abstraction-review/analyse-abstractions/prediction-failure/`. The rules of the present judges stand in `plugins/laminar/agents/review/simplicity/`.
- The check of the plugin was tuned on eval documents. On code it found 0, 2 and 0 of 11 expected lines in 3 runs, and a changed form 4, 5 and 4. These 11 lines are another set than the 11 names above.
- **What makes the full rules quiet:** the steps of a business act are no surprise, the outer name gives the purpose, and a known layout is known. The third is knowledge of software, and no generic question holds it.
- **In 100 random halves of the names, no small form passed honestly:** the choice on 1 half gave about 16 of 100 found and 5 of 100 clean reported on the other half.
- **Open ideas, with no result:** Haiku reports and a larger model judges only those names, 8 solved examples on Sonnet, and 1 call that predicts from the name alone before a second call compares.
- Do not pay again for a form of this table without a new reason. The first thing to show is, at no cost, which names the plugin asks at all.

## 6. The plugin against the lab

| Form | Lab | Stored answers of the lab through the engine | Plugin, paid | Price of the paid run |
|---|---|---|---|---|
| Haiku alone | 26 / 4, 33 / 5, 29 / 7 | 25 / 4, 32 / 5, 28 / 7 | **22 / 6**, 1 run | $0.12 |
| Mostly Sonnet | 31 / 3, 32 / 3, 30 / 3 | 30 / 2, 31 / 3, 29 / 1 | **26 / 0**, 1 run | $0.75 |
| Mostly Sonnet, without the words *each as short as it allows* | | | 24 / 0, 1 run | $0.79 |

- **The engine itself loses nothing.** The stored answers give the same results through its scripts, less the lists that it does not ask.
- **The loss comes from the call.** In the plugin the question stands far before the list, in the agent file. In the paid runs of this table, where S2n, PLACE, D1 and WORDS had no solved example, these 4 got worse, and E8 and R2h, which have 8 examples, did not.
- In the paid runs of this table, the distance of Haiku alone is outside the noise (p about 0.01). That of the form with mostly Sonnet can be chance (p 0.14). The runs with solved examples in S2n and WORDS stand below.
- **4 solved examples bring S2n back:** 8.0 of 20 folders (7, 9, 8) against 3.7 without them, and no clean one, 3 runs.
- **4 solved examples make WORDS quiet:** 1.3 found and 0 of 31 clean ones reported, against 3.0 and 4.3 without them, 3 runs.
- **Differences of the words in the plugin:** the frame of the agent file stands in place of the system line, the answer is a list of entries with their `number`, and in S2n and R2h the question stands before its definition or rules.
- **Before a question ships:** 1 message of the second step of F2 holds the instruction *Answer only about these entries*, which the rule for messages forbids. It moves into the agent file, and the question is measured again (story 10.39).
- **The setups ask only a folder, a class or a method.** On a generic list and on a document they ask nothing today (E09-REQ-85, story 10.31).

### 3 full runs with solved examples

Both forms ran 3 times in the plugin, with the solved examples in S2n of both forms and in WORDS of Haiku alone. The runs cost $1.94: $0.27 on Haiku alone and $1.67 with mostly Sonnet. A mean stands first and the single runs in brackets. In the columns by scale, found stands before the dot and clean reported after it.

| Form | Found of 40 | Clean reported of 45 | Folder, 22 / 8 | Class, 12 / 28 | Method, 6 / 9 | Single details, of 9 | Lists that change, of 85 |
|---|---|---|---|---|---|---|---|
| Haiku alone | 24.3 (23, 26, 24) | 2.3 (3, 1, 3) | 14.7 · 0 | 3.7 · 0 | 6.0 · 2.3 | 3.7 (3, 5, 3) | 14 |
| Mostly Sonnet | 27.0 (25, 29, 27) | 0.3 (1, 0, 0) | 14.7 · 0 | 8.3 · 0 | 4.0 · 0.3 | 3.0 (3, 4, 2) | 6 |

| For 50 abstractions | Calls | Dollars of run 1, 2 and 3 | Seconds of all calls in turn |
|---|---|---|---|
| Haiku alone | 166 | $0.06, $0.05, $0.05 | 390 to 395 |
| Mostly Sonnet | 96 | $0.45, $0.28, $0.27 | 210 to 227 |

- The first run of each form is dearer, probably because its cache was empty, so $0.45 is the safe number for the form with mostly Sonnet. The calls of a whole run took about 60 seconds on Haiku alone and 30 with mostly Sonnet, because they run side by side.
- 1 failing list cannot be found by either form, so the most a form can reach is 39.
- **The difference between Haiku and Sonnet is not settled.** By the majority of the 3 runs, Haiku alone wins 4 failing lists and loses 8 against mostly Sonnet (p 0.39). Mostly Sonnet is ahead in found and in clean, and it changes less between runs.
- **The present engine stands at 35 and 1**, from stored older runs, with the limits of section 1. Haiku alone wins 3 failing lists and loses 13 against it (p 0.02), and mostly Sonnet wins 2 and loses 8 (p 0.11).
- **By scale:** both forms find the same mean number on folders, and neither reports a clean folder or a clean class. All reported clean lists are methods.

| Choice of the model by scale | Found of 40 | Clean reported of 45 |
|---|---|---|
| Sonnet on classes, Haiku on folders and methods | 29.0 (26, 31, 30) | 2.3 (3, 1, 3) |
| Haiku on folders, Sonnet on classes and methods | 27.0 (24, 29, 28) | 0.3 (1, 0, 0) |

- **The 2 choices by scale are a hypothesis and no measured form.** They are counted after the fact on the stored answers of the same 85 lists. Price and time of a mixed form are not measured.
- No model is chosen here. That choice is the maintainer's and is open.

## 7. What the statements of the plan rest on

D524 rules the form of the engine, and it is built. A row *wish* below names a ruling or a plan with no measure behind it, so a measure can still open it again.

| Statement of the plan | Rests on | What to know |
|---|---|---|
| A class gives 2 lists, methods and fields (D521 z) | evidence, 3 runs | fewer clean lists reported, no more found |
| Questions differ by folder, class and method (D524 c) | evidence on code, 3 runs | nothing is known for generic lists and documents. The best questions of today were chosen by kind, so *generic* is shown for none |
| D1 needs Sonnet | evidence, 1 run beside each other and 3 runs alone | |
| Solved examples stand in the agent file | evidence, 3 runs on 30 lists for S2n | the whole form with them ran 3 times in the plugin (section 6) |
| First measure the questions, then change the structure (D524 f) | evidence | the largest loss seen is on the way from the lab into the plugin |
| The slots for further calls stay empty (D524 g) | evidence | no deciding call or check reached its bar. That the slots are needed at all is a wish |
| The present judges stay for names in code (D524 hh) | evidence | no small form came near them |
| Everything inside an abstraction is a part of what its name describes, and nothing is a detail of a part | book | the ground of D1, P1, PLACE and F2 |
| The question whether a name predicts what stands behind it | book | the ground of the questions on names |
| The schema question S2n | evidence only | the book speaks of a schema that a reader knows, and gives no test of belonging by it |
| Haiku is preferred (D521 u, NFR4) | wish | the evidence shows more changes between runs and more clean lists reported on Haiku, also in the 3 runs of the plugin, where the difference in found lists is not settled. Which gain brings in Sonnet is open (OQ-26) |
| Each question is asked 1 time (D501, D524 k) | wish | on Haiku, repeats are the best measured way to fewer clean lists reported: 3 of 3 runs give 22 / 0 |
| Code cases first, then generic lists, then documents (D521 m) | wish | |
| 1 script for each failure, 1 id for each question, folders by group (D524 a, b, d) | wish | for order and reading. No measure asks for it. Untested for the other failures |
| Every input of the present review, and the full code suite near the end (D524 h, i) | wish | |
| Every agent of the present review can move onto the engine (D524 l) | wish | no run shows it |
| No fix in a finding, and a finding also where the code breaks a rule on purpose (D524 j, m) | wish | nobody has counted how many such findings a user throws away |
| The place of the scale: the script of the failure (D524 c) | wish | for order and reading. No measure asks for it |
| UP1 first, then the other 4 at the same time, on every abstraction (D524 n) | evidence against it, and D524 (mm) replaced it with 6 questions at the same time | counted on folders and methods in the plugin (section 4) and on all code lists in the lab, where the exit loses found lists (section 10). On generic lists and documents nothing is known |
| PF5 before PF6 (D524 n) | evidence, counted on stored answers | the same findings with fewer calls (section 4) |
| No question filters a result, also not on a name that another source settles (D524 m) | wish | nobody has counted how many more findings a user gets |
| The bar of the release, such as 60 of 100 found and 5 of 100 reported (OQ-23) | nothing yet | a proposal |
| 0 flips on the whole eval suite (OKR-8, D501) | wish, against the evidence | no measured form reaches it |
| The questions work on unread cases, generic lists and documents | part evidence against it, for UP on new lists; the rest by 1 run | the final test finds 32 of 70 due lines in 12 unread documents, under the 60% of its rule. M3 misses the bar on 47 new lists with 18.1% of the clean ones reported ([analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md), section 7); stories 10.40, 10.42 and 10.25 |
| Which questions are generic | nothing yet | story 10.31 |
| The question on encapsulation | nothing yet | the ground is in the book, the measure is missing |
| A finding helps a developer | nothing yet | in the final test an independent reader calls 9 of 64 findings that no line names right or arguable, and the verdicts on UP are open. On 5 real documents an earlier form of the checks gave 76 results: 4 useful, 10 arguable, 62 useless |
| The price of a whole review with these questions | evidence, 1 run | $2.86 and 22 minutes for 12 documents beside each other, so about $0.24 for 1 |

### Numbers that changed, and which one stands

| Subject | Older number | Number that stands | Reason |
|---|---|---|---|
| Present engine | 26 / 1 | 35 / 1, with the limits of section 1 | the older grade could not read methods, and run 1 is not the text of today |
| D1 | 11 to 12.7 found | 19.0 / 2.3 | new answer line |
| Mostly Sonnet, best form | 26.0 / 1.3 and 27.3 / 1.3 | 31.0 / 3.0 | new D1. The 27.3 is a form with another question on classes |
| Haiku alone, 3 of 3 | 23 / 1 | 22 / 0 | fresh runs in place of stored ones |
| Haiku alone in the plugin | 21 found | 22 found | the grader of the plugin in place of a join by list |
| Lists with a single detail | 10 | 9 | 1 list also accepts a group of 2 |
| Full rules on names, Haiku | 18 / 5 | 18, 13, 15 / 4, 6, 7 | 1 run and a fault in a script |
| Present judges, clean lines of the confirming half | not checked | 1 of 114 | read later from the stored runs |

## 8. The local reports

All stand under `.workspace/reports/`. They are **local, not published**: git ignores them, they have no backup in git, and only the maintainer has them. A fresh clone does not hold them, so nothing in a ticket may need them. The names below leave out the date `2026-12-25-` and the ending `.md`.

**The whole picture**

- `record-of-the-experiments`: every experiment with set, runs, result and exact text, up to the evening of 2026-12-25.
- `facts-of-the-experiments`, `conclusions-so-far`, `ideas-and-their-state`: short readings of the record. They are older than the last 6 reports of the next group, so their numbers on D1, on the best form and on the present engine are out of date.
- `cold-review-of-the-experiments`, `cold-review-second-round`: 2 reviews by a reader who took no part.
- `evals-and-their-stability`, `all-questions-on-all-cases`, `which-questions-confirm-each-other`: each eval line against each question.

**The questions on an unnamed part**

- `the-yardstick-repaired`: the present engine at 35 / 1, and its limits.
- `without-answer-fast`: the answer line, the new D1 and the best form at 31.0 / 3.0.
- `the-haiku-engine-run-fresh`: Haiku alone in 3 fresh runs.
- `best-questions-in-the-plugin`: the setups, the paid runs in the plugin and the solved examples.
- `a-purpose-for-each-entry`: V2.
- `a-second-step-that-checks`: the 4 checks of a finding.
- `internals-and-direct-parts`: D1 and P1 with 3 inputs, and the first form of the best join.
- `the-engine-rules-as-small-questions`: PLACE, TAKES, WORDS and 3 questions that fell.
- `our-reading-in-the-question`: the reading rules in the grouping question.
- `the-flow-of-questions`: the 3 steps, and the source of F2.
- `methods-and-fields-apart`: 2 lists for a class.
- `the-mix-by-kind`: the choice by kind, and how much the choice flatters.
- `deciding-agent`: 1 agent that reads all answers.
- `principle-questions`: the principles of the book asked directly.
- `examples-and-the-book-in-the-prompt`, `explanations-on-haiku-and-sonnet`, `haiku-with-examples-and-not-sure`: examples, definitions and *not sure*.
- `smoke-of-the-effort-levels`: larger effort on 16 invented lists.
- `asking-whether-it-is-clean`, `a-specialist-for-each-category`, `whose-is-each-entry`, `what-each-entry-is`, `several-of-one-kind`, `the-sentence-on-kinds`, `single-details-and-short-lists`: single forms, most of them fell.
- `the-entry-a-change-adds`, `signals-of-a-script`, `the-folder-of-the-call`: the new entry, script signals, and the folder of the call.
- `right-place-found`, `findings-judged-blind`: the looser grade, and a blind reader.

**The questions on names**

- `lab-on-misleading-names`: 34 and 99 names, the single forms and the joins.
- `kinds-of-misleading-names`: the names by the book, and what rules, input and model give.
- `small-generic-questions-on-names`: the 4 small questions, and the full rules in 3 runs.
- `old-judges-and-book`: which questions the present judges ask, and the counts on the confirming half.
- `pf1-round-2` to `pf1-round-5`, and `2026-12-24-pf1-design`: the check of the plugin, on eval documents and on code.

**Documents**

- `up1-round-3` to `up1-round-7`: older questions on an unnamed part, on eval documents and code.
- `real-documents-causes`, `misses-in-real-documents`: results on real documents. Only counts may leave them.
- `first-full-review`, `second-full-review`, `third-full-review`: whole runs on the eval documents.

**The engine and the plan**

- `fast-exits-of-the-unnamed-part-check`: the order of the questions, and PF5 before PF6.
- `proposal-of-the-engine-structure`, `engine-structure-mary`, `engine-structure-winston`, `engine-structure-john`, `engine-structure-sofia`: the views behind D524.
- `moving-the-old-agents-onto-the-new-engine`: whether each agent of the present review can move, on paper.
- `winston-engine-options-and-plan`, `winston-next-hypotheses`, `cold-winston-the-engine`: options, and tests not yet run.
- `fresh-review-of-the-plan`, `nothing-lost-from-the-conversation`: gaps between the plan, the evidence and the wishes.

**The reports of 2026-12-26** are local too, outside `.workspace/`: `up1.md`, `up-pf.md`, `im-ff-li-ld.md` and `ea.md` hold the book check of the 38 questions with the proposed texts, and `tested-earlier.md` holds the 131 earlier questions. `texts-from-scratch/` holds the texts that stood only in a temporary folder.

## 9. The stored runs behind Fail Fast, Looped I/O, Leaked Details and the closed sets

These numbers come from the present code review and not from a small question. They were counted on 2026-12-25 with no model call, on 5 stored suites: 0.79.0 twice, 0.80.0, its next run, and a run of 64 cases. A reading is 1 case in 1 suite. The end result stands after the refuter and the verifier, which the review of any abstraction does not have.

| Rule | Failing cases | Found, readings | Clean lines reported in the end | What the judge alone does |
|---|---|---|---|---|
| Fail Fast | 4 | 20 of 20 | 0 of 55, on 11 clean cases | reports 3 clean cases, in 10 of 55 readings |
| Looped I/O | 7 | 28 of 28 | 0 of 20, on 5 cases that also hold clean lines | nothing on another case |
| Leaked Details, a rule at the edge | 3 | 12 of 13 | 1 of 4, on 1 clean case | also reports 1 further case in all 5 readings, which no line grades |
| Leaked Details, a core operation or a rebuilt value | 5 | 16 of 20 | 0 of 20, on 5 cases that hold clean lines | the clean case on 2 ports draws a report in all 4 readings, on an abstraction that no line grades |
| A strange value in a closed set (Unnamed Part Failure) | 4 | 6 of 8, only in 2 suites | 0 of 2, on 1 clean case | not counted |

- **What the exceptions are worth.** In the A/B of 2026-10-22 the older text of the prevention judge reported a blank price in a price list in 11 of 12 calls and an export with a failed price source in 12 of 12. With the limit on a result that claims nothing false, both fell to 0 of 12, and the failing cases stayed at 6 of 6. So this limit is the one that a small question must keep.
- **A silent guard that nobody acts on** stayed at 12 of 12 with the judge. Only the refuter took it away, in 11 of 12 calls.
- **On a named decider:** 27 decisions with a repeat were asked who works them out, on the newest stored runs of the 18 eval documents. 6 name somebody.
- **Size of the 18 eval documents**, from the same stored files, as mean (least to most): 92 abstractions (36 to 233), 17.7 decisions (5 to 41), 26.5 calls, reads and writes (8 to 60), 13.7 callers (5 to 25), 16.6 abstractions with their own text or that a reader must open (9 to 39), 159 calls of the checks (56 to 539). None holds an `enum`.
- **Limits:** the judges were tuned on these cases, and the cases are of both halves. The numbers say which rule and which exception works, and nothing about a small question on Haiku.

## 10. The flow of UP, counted with the earlier questions

Counted on 2026-12-26 on stored Haiku answers of the tuning half, 3 runs, with no model call. A cell gives the means of found of 40 / clean reported of 45. The lab columns read the answers where each question was asked on each list.

| Join | Lab, as asked | Lab, class groups cut to 1 list | Plugin, each question on some kinds |
|---|---|---|---|
| A. Present: UP1 stops, then 1 is enough | 23.0 / 20.0 | 24.3 / 11.3 | 24.0 / 2.3 |
| B. All at once, 1 is enough | 28.0 / 20.0 | 28.3 / 11.3 | 24.3 / 2.3 |
| C. 2 name the same entry | 19.7 / 4.7 | 19.3 / 1.3 | 7.3 / 0 |
| D. 2 name mostly the same entries | 14.7 / 4.0 | 15.3 / 1.0 | 5.7 / 0 |
| E. Only UP1 needs a second | 24.3 / 8.3 | 24.3 / 4.0 | 15.7 / 0 |
| F. UP1 and UP4 need a second | 22.7 / 7.0 | 22.7 / 4.0 | 12.0 / 0 |
| G. A clear UP1 stops, else as E | 23.7 / 17.3 | 23.7 / 9.7 | 19.7 / 2.3 |
| I. As E, with U20 of 2 entries or more as a second voice | not counted | 26.7 / 4.3 | not asked |

- **The exit after UP1 never helps the result.** B finds as much or more in every column and reports the same clean lists.
- **E frees 8 clean lists against A**, by the majority of 3 runs, wins 3 failing lists and loses 3. I frees 7, wins 3 and loses 1.
- **No join is settled.** Chosen on 1 half and counted on the other, 400 times, A to G give 54 of 100 found and 7 of 100 clean, with I 62 and 9, and with 8 forms of U20 and U21 64 and 12.
- **Of the earlier questions only U20 is worth a place in the first measure.** Section 17 of the flows document holds the count of each.
- **The rulings D521 (bb) and (cc) change little here.** 3 of the 85 lists are borderline, and none of the 5 questions reports them. A group that is the whole list, which must count now, gives A and B 1.0 clean list more and the other joins but G none.
- **The first measure did not repeat this gain** (section 11).
- **Limits:** the texts are earlier ones, the question stood after the list, and the cut of the class groups is an estimate and no answer. The questions were built on these lists.

**What the stored code reviews can show.** Each stored run of version 0.79.0 on the 73 open cases asked only the judges that its case tests: 308 of 1,889 planned judge calls. So the older review judged 56 of the 274 abstractions that UP asks there, 127 of 781 for PF, 61 of 225 for FF and 4 of 18 for LI. Where it is silent elsewhere, it was not asked, and that is no sign of clean code.

The scripts and their output are local and not published: `joins.txt`, `split.txt`, `voices.txt`, `flows-with-voices.txt`, `overlap-of-5.txt` and `after-the-rulings.txt`.

## 11. The first measure of the flow of UP

The rounds after this measure stand in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md).

Measured on 2026-12-26 on Haiku with low effort, 3 runs, every question on every list with no exit. 120 lists of 103 cases of the tuning half: 46 must be reported and 68 are clean. $1.61 for 4,092 calls, the sessions included. The joins, the causes, the repeats and the next round stand in section 17 of the flows document.

A cell gives the means of clean reported of 68 / found of 46 / right details of 46. *New* is the text that the book check of 2026-12-26 proposed. *Exchange* puts the present text of 1 question back into the new flow with join B, by the majority of the runs.

| Id | Present text alone | New text alone | Exchange: right won and lost, clean added | What the new text does | State |
|---|---|---|---|---|---|
| UP1 | 7.7 / 26.7 / 18.3 | 4.0 / 23.7 / 15.3 | 5 and 2, 3 | says `none` or `not sure` where Name says a kind or the entries are acts, and leaves out the entry that makes the thing | the new text fell; 3 sentences leave in the next round |
| UP2 | 1.0 / 13.7 / 7.7 | 0.3 / 10.7 / 5.3 | 0 and 0, 0 | quieter; the flow with join B loses no list without it | open: it helps only where 2 questions must agree |
| UP3 | 15.7 / 25.0 / 19.0 | 7.0 / 19.0 / 10.7 | 6 and 0, 10 | frees the most clean lists; says `here` for a small piece alone; puts an act into the value that it sets | the present text fell as a question that reports alone; the new one needs a change or a second voice |
| UP4 | 4.7 / 21.3 / 15.7 | 0.3 / 14.7 / 10.7 | 3 and 0, 4 | names no schema on 65 in place of 45 of 138 answers on failing lists, and on 129 in place of 71 of 204 on clean ones | the new text holds: the quietest voice for what it finds |
| UP5 | 2.3 / 3.3 / 2.7 | 2.0 / 3.7 / 2.0 | 1 and 0, 2 | nearly the same | stays; it alone finds `loopItemsCheckStockAndReserve` |
| UP20 | 4.7 / 16.3 / 13.7 | not changed | not counted | as a second voice it adds 2.7 lists with right details to join E and 0.3 clean ones, with the new texts | open: helps, no gain by the rule |

- **No flow is a gain by the rule fixed before the answers.** The present flow has 23.3 / 42.3 / 33.7, the new texts with join B 10.7 / 36.7 / 27.0.
- **The lab does not foretell the plugin.** The present UP3 alone reports 15.7 of 68 clean lists here and reported 2.0 of 45 there, on other lists and with other words around the question. So the gain of join E in section 10 did not come back.
- **23 to 56 of the 120 lists change between 3 runs**, by the flow. A vote of 3 answers before the join takes 3.7 of 10.7 wrong lists away with the new texts and join B, and finds nothing more.
- **Limits:** code only, no list of a document. The sentences of a text changed together, so no measure says which 1 sentence did it. The questions were built on these lists. A voted flow has 1 result and no spread.

The answers, the scripts and the counts are local and not published: `joins.txt`, `repeats.txt`, `lost.txt`, `shifts.txt`, `mixes.txt`, `script-causes.txt` and `documents.txt`.

## Risks and unknowns

- **The numbers change on new lists.** For UP, the clean lists reported rise from 8.8% to 18.1% on 47 new lists, and the right details rise from 58.7% to 79.7%. Part of the first rise comes from the length, because the new clean lists are longer. For all failures together, the final test finds 46% of the due lines in unread documents. Story 10.40 and the generic lists of story 10.42 can tell.
- **The yardstick is weak on methods**, so a comparison on methods means little.
- **8 clean folders are few.** *Quiet on folders* rests on them and on 23 short ones for Haiku.
- **The reports have no backup in git.** If they are lost, this file and the setup files keep the texts and the numbers, and the single answers are gone.
- **This file grows old.** The session that ends a measure writes its result here and changes the state of its row, and the newest result wins.
