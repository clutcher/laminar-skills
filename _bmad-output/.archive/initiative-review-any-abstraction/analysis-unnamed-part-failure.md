---
title: "Analysis: all results on the unnamed part failure"
type: analysis
author: bmad-agent-architect
status: draft
created: 2026-12-26
updated: 2026-12-26
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, plugins/laminar/evals/review/]
---

# Analysis: all results on the unnamed part failure

## Table of Contents

- [Summary](#summary)
- [1. How to read the numbers](#1-how-to-read-the-numbers)
- [2. The categories of the lists](#2-the-categories-of-the-lists)
- [3. Which question sees which category](#3-which-question-sees-which-category)
- [4. The flows tried](#4-the-flows-tried)
- [5. What fell, and why](#5-what-fell-and-why)
- [6. What is open](#6-what-is-open)
- [7. Round 3](#7-round-3)
- [8. What ships, and the final test](#8-what-ships-and-the-final-test)
- [9. The names that mislead](#9-the-names-that-mislead)
- [10. Where the details stand](#10-where-the-details-stand)

## Summary

This is the 1 document that D524 (dd) asks for. An unnamed part failure is a list where details stand beside parts, and the part that they belong to has no name there.

- **UP ships in release 1 with its numbers stated,** by D524 (ll) and (mm). It uses 6 questions on Haiku and the nearest join of section 7: 55.1% and 5.4% on the older lists, 81.2% and 8.3% on the new ones.
- **It does not pass the bar on both sets.** The bar of D524 (bb) is at least 60% of the failing lists found with the right details, and at most 10% of the clean lists reported. No other flow passes it either. D524 (ll) ends the rule that kept UP out.
- **In the final test on 12 unread documents** it finds 7 of 12 due lines and gives 31 findings that no line names. Their verdicts wait for a person (section 8).
- **Finding is not the problem.** Each of the 46 failing lists is seen with the right details by at least 1 small question, in at least 1 run.
- **Telling a right part from a wrong one is the problem.** Each flow that finds more than M3 also reports more clean lists.
- **On 47 new lists M3 finds more and also reports more:** 79.7% and 18.1%. These lists shaped no question. No join, second look or added question holds the bar on both sets (section 7).
- **The present code review is far better on the older lists:** it reports 43 of the 46 failing lists, 39 with the right details, and 2 of the 68 clean ones.
- **109 lists stay unread** for release 2.

Sections 2 to 7 were written before D524 (ll). They show how the join was found.

## 1. How to read the numbers

- **The older lists:** 120 lists of code from the tuning half of the code eval cases. 46 must be reported, 68 are clean, 4 count neither way and 2 have no line. They are folders, classes and methods. Sections 2 to 6 count on them.
- **The new lists:** 49 lists written for round 3, after the texts of UP1 to UP5 and UP20 were frozen. 23 must be reported, 24 are clean and 2 count neither way. No person has confirmed their verdicts yet.
- **A pair such as 58.7 and 8.8** gives 2 shares in percent. The first is the failing lists found with the right details. The second is the clean lists reported. Each is the mean of 3 runs with 1 answer for each question, unless the text says otherwise.
- **M1** reports each group that 1 of the 5 questions UP1 to UP5 names. **M3** is M1 with 1 change: a group of UP3 counts only where another question also names 1 of its entries.

| Kind of number | Which ones | What it can show |
|---|---|---|
| Measured with paid runs, on tuned lists | the older flow of the plugin, where UP1 ran first, and the answers to UP1 to UP5 and UP20 in rounds 1 and 2 | what the questions answer on lists that shaped them |
| Counted on stored answers, on tuned lists | the joins M1 and M3, all of sections 3 and 4, and the question on belonging in section 5 | which join of old answers looks good; no new answer was asked for the flows of section 4 |
| Measured with paid runs, on the new lists | M3, the checks of 1 part, the added questions and Sonnet on top, in section 7 | how a text acts on lists that did not shape it |
| Counted on the answers of the new lists | the joins of section 7 | less than a measure, because the joins were chosen after these answers were read |
| Measured on the 109 unread lists | **nothing** | they stay unread for a flow that first passes on both sets |

- **Documents:** the only measure of today's questions on documents is the final test in section 8, with 1 run. By D524 (bb), lists that the review extracts from a document are judged like lists of code, so these numbers count for them too. An older form of UP1 found 8, 8 and 9 of 20 planted failures in the 18 eval documents. Those documents had already served earlier rounds.
- **The noise:** 1 failing list is about 2 points. In 3 runs M3 has 29, 28 and 24 right lists of 46.
- **The length nearly gives the answer:** 35 of the 68 clean lists have 2 entries, and only 3 of the 46 failing ones do. So a gain counts only where it also stands on lists of 3 entries or more. There M3 has 62.8 and 14.1.

## 2. The categories of the lists

1 reader sorted the lists by the book and the rulings, before that reader opened any answer. No second reader checked the sort. The examples are invented for this document.

### Lists that must be reported

| Category | Lists | What a reader meets | Shop example, with the details in bold |
|---|---|---|---|
| Several of one kind | 12 | 2 or more things of the same kind stand beside things of other kinds, and the kind has no name | folder `cart`: CartRepository, **CartPriceService, CartMergeService** |
| Steps of one unnamed work | 7 | several steps do 1 piece of work together, beside whole steps | method `placeOrder`: **sumLines, subtractDiscount, addTax**, chargePayment, sendConfirmation |
| Facts of one unnamed thing | 7 | several values describe 1 other thing that has no name | class `Order`: id, status, **carrierName, trackingCode, shippedOn** |
| Work on one unnamed subject | 6 | several acts are about 1 smaller subject, and they are not steps of 1 work | class `Cart`: addLine, removeLine, **findNearestStore, readStoreHours** |
| One detail alone | 6 | 1 entry is for something that neither the name nor a neighbor names | class `Shipment`: id, address, status, **customerBirthday** |
| Detail beside its named part | 5 | 1 entry serves a part that a neighbor already names | folder `shop`: payments/, orders/, **PaymentRetryTimer** |
| Divided by another choice | 3 | 1 entry divides the content in another way than its neighbors | folder `shop`: orders/, customers/, **database/** |

### Clean lists, and what tempts a question to report them

| Category | Lists | The temptation | Why it is clean | Shop example |
|---|---|---|---|---|
| Named part beside others | 12 | a folder stands beside single files, so the list looks uneven | the several have their name | CartRepository, services/ |
| Steps of one act | 12 | the steps differ in size | each is a step of the act that the name says | `cancelOrder`: findOrder, cancel, save |
| All of one kind | 12 | the whole list looks like 1 group | the name already says that group | `OrderStatus`: PLACED, PAID, SHIPPED |
| Operations on the named thing | 10 | the acts are different work | a name that says a thing passes with the operations on it | `Cart`: addLine, removeLine, calculateTotal |
| One part each | 8 | 1 entry looks foreign | each entry is the whole of its own part | orders/, customers/ |
| Another thing by its name | 8 | 1 entry is another thing than the whole | it stands as 1 name or 1 key, with no loose fact | `Order`: id, status, customerId |
| Facts of the whole | 6 | 2 facts share a word | each says something about the whole | `Parcel`: maxWeight, maxLength, label |

6 expected lines of the older lists looked doubtful to this reader, and they are not changed. They need the word of a person.

## 3. Which question sees which category

The counts are stored answers on tuned lists. For each category the table shows a question that finds much, and what the same question reports on clean lists. *Runs* says how many runs are stored; a row with 1 run is weak. The question was picked after the count, so each row flatters.

| Category | M3 finds | A question that finds more | It finds | It reports of the clean lists | Runs |
|---|---|---|---|---|---|
| Several of one kind | 8.3 of 12 | Is there 1 plain word that says what 2 or more of these are, and that is wrong for the others? | 11 of 12 | 20 of 37 | 1 |
| Steps of one unnamed work | 5.7 of 7 | Which of these do 1 job together that you can name? | 6.3 of 7 | 30.3 of 66 | 3 |
| Facts of one unnamed thing | 4.3 of 7 | Which of these are together for the same thing, where that thing is less than Name? | 6 of 7 | 15 of 66 | 1 |
| Work on one unnamed subject | 4.3 of 6 | Which of these do 1 job together that you can name? | 5.3 of 6 | 30.3 of 66 | 3 |
| One detail alone | 2.3 of 6 | Does Name follow the Single Level of Abstraction Principle, and which entries break it? | 4.3 of 6 | 9 of 66 | 3 |
| Detail beside its named part | 2 of 5 | What is each of these? | 4.7 of 5 | 24.3 of 66 | 3 |
| Divided by another choice | 0 of 3 | Do these all divide Name in the same way? | 2 of 2 asked | 7 of 37 | 3 |

- **The questions of the engine:** UP1 (which are together) sees steps best, with 5.7 of 7. UP4 (which schema) sees several of one kind, with 7.3 of 12, and reports 0.3 of 68 clean lists. UP3 (where each belongs) sees a detail beside its named part, with 2.7 of 5, and reports 8.3 of 68. UP2 and UP5 find little and are quiet.
- **The weak places of M3** are 1 detail alone, a detail beside its named part and a list divided by another choice.
- **On clean lists** M3 mostly reports steps of one act and operations on the named thing, with 2.3 lists each.
- **No question is good and quiet on every category.** The one that sees a category best often reports a third or more of the clean lists.

## 4. The flows tried

Every flow was counted on stored answers of Haiku, with no new call. *Honest* means that the flow is chosen on 1 half of the lists and counted on the other half, both ways. *Chosen on all* is not honest, and it shows how much the choice flatters. Both halves are still tuned lists. *20 splits* repeats the honest count on 20 other splits. All rows use questions with 3 stored runs, and the rule of choice is the most right lists under the limit on clean ones.

| Flow | Honest | 20 splits | Chosen on all |
|---|---|---|---|
| **M3, the base, not chosen on halves** | **58.7 and 8.8** | | |
| M1, the base, not chosen on halves | 65.2 and 19.6 | | |
| **Trees** | | | |
| A loud finder, then 1 question that sets a harmless list aside | 57.2 and 9.3 | 55.1 and 10.5 | 60.1 and 8.8 |
| M1, then a set-aside question for each place, such as a folder | 53.6 and 6.9 | 53.9 and 12.0 | 61.6 and 3.4 |
| 1 finder and 1 set-aside question for each place | 39.9 and 13.7 | 34.1 and 12.8 | 58.7 and 7.4 |
| **A finder for each category** | | | |
| With its own set-aside question, side by side | 63.0 and 17.2 | 56.1 and 17.2 | 65.2 and 6.9 |
| The same beside M3, for what M3 misses | 70.3 and 22.1 | 69.4 and 22.7 | 76.8 and 12.7 |
| M3 and 1 more finder with its set-aside question | 60.9 and 13.2 | 61.5 and 13.4 | 63.8 and 8.8 |
| **Panels of different questions** | | | |
| 3 to 5 questions, and 2 or 3 agree | 51.4 and 14.2 | not counted | 55.8 and 9.3 |
| A panel for each place | 58.7 and 13.7 | 52.9 and 13.3 | 71.0 and 9.8 |
| M3 and a panel beside it | 59.4 and 15.7 | not counted | 62.3 and 9.8 |
| M1, and a panel votes on each part | 52.9 and 11.3 | 56.7 and 10.8 | 60.9 and 8.3 |
| M3, and the parts of M1 that a panel supports | 60.9 and 12.3 | 59.8 and 11.1 | 60.9 and 9.3 |
| **Sorting the list first** | | | |
| By place, which the script knows | 46.4 and 13.7 | 42.4 and 13.3 | 64.5 and 9.3 |
| Things, facts or steps | 48.6 and 13.2 | 43.4 and 13.9 | 63.0 and 8.8 |
| Technical or business | 58.0 and 7.8 | 50.0 and 11.3 | 60.9 and 9.8 |
| A known schema or none | 45.7 and 10.3 | 50.1 and 12.5 | 61.6 and 7.8 |
| What the thing is, or its form | 60.1 and 10.8 | 51.1 and 10.5 | 62.3 and 9.3 |

- **No flow passes the bar in the honest count.** The nearest is sorting by what the thing is or its form. It has 60.1 and 10.8, and falls to 51.1 on the 20 splits.
- **On the 20 splits no flow counted there is on average as good as M3 in both numbers.** 2 flows were not counted there, because their count is slow.
- **The last column shows the trap.** Nearly every flow looks good there, because up to 32,347 forms of 1 flow were tried and the best was taken.
- Wider sets of questions, also those with 1 run or fewer lists, gave no flow that holds.

## 5. What fell, and why

| What | Result | Why it fell |
|---|---|---|
| The older flow of the plugin | 73 and 32 in round 2 | it finds much because it reports about a third of the clean lists |
| Round 1: new texts for UP1 to UP5 | no gain by the rule fixed before; 27.0 of 46 right and 10.7 of 68 clean lists reported with M1 | UP1 went silent on kinds and acts, and UP3 passed small pieces that stand alone |
| Round 2: new texts for UP1 and UP3 | M3 had 56.5 and 8.8, and with the older texts 58.0 and 10.3 | UP1 shows no change beyond the noise. UP3 wins some lists and loses others |
| 3 answers to the same question, by majority | M1 in round 2: 59 and 16 | fewer clean lists, but also fewer right details. D524 (bb) now forbids it in the engine |
| 1 more question on folders: *Does each of these belong to what Name describes?* | M3 rises from 58.7 to 63.8, and clean lists from 8.8 to 15.7 | it calls a named folder or an odd file foreign. A first count looked good only because most clean folders had no stored answer |
| M1 with no word on lists of 2 entries | 60.1 and 9.3 | it uses the length of the lists and not the failure. On lists of 3 entries or more it has 64.3 and 18.2 |
| 1 large question, or a stronger model in its place | up to 25 of 49 failing lists found and 5 to 6 of 78 clean ones reported, on an older set | set aside by D521 (u). By D524 (dd) Sonnet comes only as a step on top of a Haiku flow, and a long prompt is used on neither model |

1 change of the script stays in the M3 of 58.7: a small exact part is kept also where a larger part holds its entries. It moves the right details from 56.5 to 58.7 and leaves the clean lists as they are.

### The yardstick on the same 120 lists

Counted on stored reviews of the present code review, with no new run.

| Place | Failing reported | With the right details | Clean reported |
|---|---|---|---|
| Folder | 24 of 26 | 23 of 26 | 0 of 29 |
| Class | 12 of 13 | 12 of 13 | 1 of 27 |
| Method | 7 of 7 | 4 of 7 | 1 of 12 |
| **All** | **43 of 46** | **39 of 46** | **2 of 68** |

- **Mixed versions:** for each list the newest stored result counts, so several texts of the judges are joined. No stored run holds the exact words of today.
- **Few runs:** most methods have 1 run. Folders are less steady than the newest result shows: 55 of 73 stored runs report the failing ones.
- **Tuned lists:** the judges were tuned on these cases too, so this is no number for new code. The review was not run on the 47 new lists.
- **Another price:** the review uses stronger models, long rules, a refuter and a verifier.

## 6. What is open

This is what sections 2 to 5 left open. Section 7 shows what round 3 tried on it.

- **A question that tells a right part from a wrong one.** It gets a part that a finder has named, and says whether the entries are details of that part or stand well as they are. No stored question does this well enough. It must pass steps of one act and operations on the named thing, and it must keep 1 detail alone.
- **The 3 weak categories.** 1 detail alone, a detail beside its named part and a list divided by another choice are 14 of the 46 failing lists, and M3 finds 4.3 of them.
- **The distance to the yardstick.** By D524 (ff) the yardstick is the present code review on the same lines. It stands at 39 of 46 with the right details and 2 of 68 clean, and M3 at 27 of 46 and 6 of 68.
- **More lists.** The categories are small, and in the older lists several stand in only 1 place: every list of steps of one act is a method. A result there cannot tell the category from the place.
- **The doubtful lines** wait for a person.

## 7. Round 3

47 of the 49 new lists count. All numbers of this section are the mean of 3 runs, except the second look at 1 part, which had 1 run. The bar is the same on both sets: 60 and 10. The rule of each step was written before its answers. The round took 1,773 calls and $1.10.

### M3 on the new lists

- **M3 has 79.7 and 18.1.** By run it finds 18, 19 and 18 of 23 and reports 3, 2 and 8 of 24.
- **Part of the rise on clean lists is the length.** 23 of the 24 new clean lists have 3 entries or more, and only 33 of the 68 older ones. On such lists alone M3 has 81.7 and 17.4 here, and 62.8 and 14.1 on the older lists.
- **The clean side is unsteady:** run 3 reports 4 times as many clean lists as run 2. 14 of the 47 lists change between the runs.
- **It mostly reports** steps of one act and operations on the named thing, as on the older lists, and also facts of the whole.
- **M5** is M3 with 2 changes of the join: the 1 entry that a group leaves out is reported too, and a group is dropped where its kind already stands beside it as a name. It has 59.4 and 8.8 on the older lists, and 82.6 and 16.7 on the new ones. The 2 changes were made after the answers on the new lists were read.

### A second look at 1 part

The idea: loud finders name parts, and short questions then check each part. The checks never say that somebody found something. They ask what an entry is about, whether it is all of that or only a bit, and which entries always appear together.

- **It fell.** The checks kept 5 of 17 right findings and 1 of 12 wrong ones on clean lists. The rule asked for 60% of the right ones. The checked flow had 13 of 23 right, and M3 had 18 of 23 on the same run.
- **Why the idea failed and not only the text:** a check that sees only 1 part gets the same names as the finder and no new fact. An entry that is a detail of the whole can be complete in itself, so *is it all of that* lets it go. Steps that do 1 work need not always appear together. Earlier checks of a found group, in the evidence document, fell too: they lose right findings with the wrong ones. This is a reading of the answers and no separate test.

### A second different question must agree

The table counts joins on the answers of the 6 questions of M3. *Needs a second* means that the group counts only where another question names 1 of its entries. 9,216 joins were counted, and **none holds the bar on both sets**.

| Join | Older lists | New lists |
|---|---|---|
| M3 | 58.7 and 8.8 | 79.7 and 18.1 |
| M5 | 59.4 and 8.8 | 82.6 and 16.7 |
| **The nearest: each group of UP1 needs a second, and so does 1 entry alone of UP3 or UP20** | **55.1 and 5.4** | **81.2 and 8.3** |
| M3, and every group needs a second | 40.6 and 2.5 | 65.2 and 4.2 |
| Chosen on the older lists, counted on the new ones | 62.3 and 9.3 | 87.0 and 16.7 |
| Chosen on the new lists, counted on the older ones | 44.9 and 5.4 | 81.2 and 4.2 |

The nearest join was picked from all of them after the count, so it flatters. It asks 6 calls for 1 list, as M3 does.

### 1 more quiet question as the second voice

The added question finds nothing alone. It only supports a group of UP1, or 1 entry alone of UP3 or UP20. It costs 1 call more for each list. The run took 514 calls and $0.12.

| Added question on Haiku | Older lists | New lists | Result |
|---|---|---|---|
| D1: *Which of these group into 1 item? Leave alone what stands for itself.* | 62.3 and 9.8 | 87.0 and 22.2 | passes only the older set |
| F2n: *What is each of these for a software developer? Give each 1 technical word.* | 62.3 and 8.8 | 84.1 and 15.3 | passes only the older set |
| E2: *Are 2 or more of these, but not all, together 1 part that has no name here?* | 59.4 and 7.4 | not asked | misses on the older set already |

D1 here is a question on groups. It is not the D1 of the evidence document, which asks for a direct part.

### Sonnet on top

Sonnet gets 1 of the same short questions on the whole list, only where a finding of Haiku has no second voice. It is not told what Haiku found. That is about 1 list in 4. The run took 252 calls and $0.66, so a call costs about 11 times a call of Haiku.

| Question on Sonnet | Older lists | New lists | Result |
|---|---|---|---|
| D1 | 52.9 and 7.4 | 75.4 and 13.9 | misses on both sets |
| F2n | 57.2 and 4.4 | 68.1 and 12.5 | misses on both sets |

Sonnet takes wrong reports away, and it takes right ones away too.

### What stays unread

- **49 lists**, the other half of the lists written for round 3. No question was asked on them.
- **60 lists** from round 2, which no flow has reached.

### What release 2 starts from

- **First the name of the list:** a person says whether a list under a heading is judged by the heading or by the thing that it is about. Every count on documents depends on it.
- **The cause of the wrong reports:** a question on what belongs together also finds a group in a list that is fine.
- **The start:** the join that ships, 55.1 and 5.4 on the older lists and 81.2 and 8.3 on the new ones. It lacks right details on the older lists.
- **What to look for:** a new kind of question, or a new fact in the message, that shows whether the name already covers the group.
- **Do not try again:** a check of 1 found part, the same question asked more often, or another join of these 6 questions.
- **Do not pay again** for D1, F2n or E2 as the added voice, or for D1 or F2n on Sonnet.

## 8. What ships, and the final test

### The join that ships

It is the nearest join of section 7, with the 2 changes of M5 and 1 rule for documents. The 2 changes move neither number on either set. [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md), section 4, holds all rules.

- A group of UP1 always needs a second of the 6 questions that names 1 of its entries. So does a group that is the whole list.
- 1 entry alone of UP3 or UP20 needs a second question. In a document 1 entry of UP5 needs it too.
- **UP2 and UP4 can report a group with no second question**, and in code UP5 can. 1 detail of UP2 stands alone also in a document.
- **A list under a heading is judged by the heading as its name**, and not by the thing that the list is about.

### The final test

The whole skill ran 1 time on 12 documents that no question had read.

| | UP |
|---|---|
| Due lines found | 7 of 12 |
| Clean lines reported | 3 |
| Findings that no line names | 31: 26 called wrong and 5 arguable by an independent reader |

- **The 31 verdicts are open.** The reader often judged a list by the thing that it is about, and the questions judged it by its heading. A person must say how such a list is read.
- **The rule on UP5 in documents came after the test.** On the stored answers it leaves 22 findings in place of 31, and the 7 found lines stay. It was chosen on these documents, so this proves nothing.
- The result for all failures stands in [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md), section 18.

## 9. The names that mislead

The names went through the same method, and [analysis-misleading-names.md](analysis-misleading-names.md) holds the result. In short: the present code review finds 64 of 70 failing names and reports 2 of 163 clean ones. No flow of short questions comes near it, so by D524 (hh) it stays the judge of a name in code in release 1.

## 10. Where the details stand

- **The rulings:** D521 says which lists fail, and D524 (bb), (dd) and (ff) set the bar and the order of the work, and (ll), (mm) and (rr) say what ships and what the final test gave, in `docs/records/decisions.md`.
- **The questions:** every question asked, with its texts and earlier results, in [analysis-evidence-of-the-questions.md](analysis-evidence-of-the-questions.md).
- **The flow and its joins:** sections 4 and 17 of [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md).
- **The lists:** the cases with their expected lines in `plugins/laminar/evals/review/`.
- **The single answers and the count scripts** are local and not published, so a fresh clone cannot repeat the counts. This document keeps their results.
