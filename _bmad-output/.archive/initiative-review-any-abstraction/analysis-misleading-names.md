---
title: "Analysis: all results on the names that mislead"
type: analysis
author: bmad-agent-architect
status: draft
created: 2026-12-26
updated: 2026-12-26
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md, _bmad-output/.archive/initiative-review-any-abstraction/analysis-unnamed-part-failure.md, plugins/laminar/evals/review/, plugins/laminar/evals/abstraction-review/]
---

# Analysis: all results on the names that mislead

## Table of Contents

- [Summary](#summary)
- [1. The categories](#1-the-categories)
- [2. The yardstick](#2-the-yardstick)
- [3. The flows of stored questions](#3-the-flows-of-stored-questions)
- [4. The 2 new questions](#4-the-2-new-questions)
- [5. The final test on documents](#5-the-final-test-on-documents)
- [6. What release 2 starts from](#6-what-release-2-starts-from)
- [7. Where the details stand](#7-where-the-details-stand)

## Summary

A name misleads where a reader predicts something from it that is not so, or can predict nothing. The search follows the method of the unnamed part failure in [analysis-unnamed-part-failure.md](analysis-unnamed-part-failure.md): categories first, then the questions for each category, then flows.

- **In release 1 the present code review stays the judge of a name in code**, by D524 (hh). It finds 64 of 70 failing names and reports 2 of 163 clean ones.
- **No flow of short Haiku questions comes near it.** The best quiet flow, chosen on 1 half and counted on the other, finds 25% and reports 8% of the clean names.
- **1 new question holds in its first run:** which outcome the name of a test tells. It waits for release 2.
- **Names in documents are judged by the small questions** in release 1. They find most lines there that tuned them, and far fewer in unread documents.
- **In the final test on 12 unread documents, PF finds 9 of 32 due lines.** It reports 8 clean lines and gives 10 findings that no line names (section 5).
- **All other numbers here come from open eval lines**, except the closed cases in the yardstick, which enter only as counts.

## 1. The categories

1 reader sorted 305 lines by the book and the rulings, before that reader opened any answer: 244 from code and 61 from documents. No second reader checked it. 104 lines must be reported and 201 are clean. The examples are invented for this document.

### Lines that must be reported

| Category | Lines | What a reader meets | Shop example |
|---|---|---|---|
| Another kind of thing | 19 | the name says 1 kind of thing, and another kind stands there | `countOpenOrders` returns a page of orders |
| Says nothing of the purpose | 16 | the name fits anything | `CartHelper` |
| Another subject | 15 | the content is about another subject | `StockReport` holds prices |
| Says how and not what for | 11 | the name tells the value or the way, and not the meaning | `FOURTEEN` for the days of a return |
| Limit or state not kept | 10 | the name states a limit or a state that the content breaks | `ReadOnlyCatalog` saves a product |
| Part left unsaid | 10 | the name leaves out a condition or a loss | `getOrders` leaves out the cancelled ones |
| Read that changes | 8 | the name promises an answer, and the call also changes something | `getCartTotal` stores a discount |
| Input tells another story | 5 | the input is wider, unused or picks another act | `calculateShipping(Order)` reads only the weight |
| Act with a second act | 6 | the named act runs, and so does a second act that is no step of it | `printInvoice` also closes the order |
| Thing with foreign work | 4 | 1 duty belongs to another subject | `ProductCatalog` sends mail |

The last 2 are parts that do not fit the name of their whole. In the other 8 the name misleads by itself.

### Clean lines, and what tempts a question to report them

| Category | Lines | The temptation |
|---|---|---|
| Says exactly what it holds | 26 | the name is long or unusual |
| Folder of one layer | 25 | the files are about several subjects |
| Act with the steps it needs | 22 | `placeOrder` also stores and charges, and the name does not say so |
| Each part tells of the whole | 21 | a field names another thing |
| Folder of one subject | 21 | an interface or a subfolder stands beside the others |
| Answer and no change | 20 | the method reads another source on the way |
| Name of a known form | 17 | a builder step or an accessor has no verb |
| Text tells more and denies nothing | 15 | the text adds facts that the name does not hold |
| Thing with its own work | 15 | the thing also calculates |
| Short name read with its outer name | 10 | the name alone is general |
| Change that the name says | 7 | the method changes data |
| Work with its technical means | 2 | threads or batches stand among the steps |

- **32 of the 104 failing lines rest on a rule narrower than the book**, so a question of the book can pass them and still be right.
- **13 failing lines are out of reach of every wording**, because the message of today does not hold what shows the failure, such as the places that use the name.
- **14 failing and 10 clean lines are doubtful** and wait for a person.

## 2. The yardstick

The present code review on the names in code of today, counted on stored reviews. The closed cases enter only as counts.

| Kind | Failing found | Clean reported |
|---|---|---|
| Folder | 4 of 4 | 0 of 45 |
| Class | 17 of 19 | 1 of 48 |
| Method | 27 of 31 | 1 of 61 |
| Variable | 16 of 16 | 0 of 9 |
| **All** | **64 of 70** | **2 of 163** |

- **Limits:** for each line the newest stored result counts, so 4 versions of the judges are mixed. No stored run holds the exact words of today. Most methods and variables have 1 run. The judges were tuned on these cases. 11 clean lines have no result.
- **Over all stored runs** it reports 109 of 124 failing results and 11 of 365 clean ones.
- The older 18 of 24 is too low, because 10 failing names had no result in the run that it used. On the 34 failing and 99 clean names of section 3 the newest results give 32 of 34, and 0 of 98.
- The review does not judge documents, so there is no yardstick for them.

## 3. The flows of stored questions

Counted on stored answers with no new call: 53 short Haiku questions on 34 failing and 99 clean names in code. A pair gives the failing names found and the clean names reported, in percent. *Honest* means chosen on 1 half and counted on the other. The rule of choice is the most found with at most 5% clean.

| Flow | Honest | 20 further splits | Chosen on all names, not honest |
|---|---|---|---|
| 1 question alone | 15 and 2 | 10 and 7 | 15 and 2 |
| A finder, then a question that sets a harmless name aside | 18 and 9 | 11 and 10 | 20 and 5 |
| **2 finders side by side** | **25 and 8** | **18 and 11** | 25 and 4 |
| A panel, 2 or 3 agree | 13 and 9 | 14 and 11 | 30 and 4 |
| A finder for each category, with its set-aside question | 28 and 21 | 22 and 20 | 36 and 5 |
| A flow for each kind of thing | 34 and 24 | 24 and 20 | 44 and 4 |
| Sorted first by an easy question, best of 4 | 27 and 15 | 13 and 15 | 38 and 5 |

- **More freedom in the choice brings clean reports and not found names.** The last column looks good and does not hold on the other half.
- **The long rules of the present judges in 1 Haiku call** find 15.3 of 34 and report 5.7 of 99. So even a long prompt, which D524 (dd) leaves out, finds under half.
- **In documents** the same kind of small question finds 28 to 33 of 34 and reports 2 to 5 of 27. A document states the failure in 1 sentence, and the texts were tuned on these lines, so this says nothing on code.

## 4. The 2 new questions

These are paid runs on Haiku, 1 run each, on open names. All calls together cost about $0.03.

| Question | Result | State |
|---|---|---|
| *Which words of the name of a test say what must come out of the tested act?* A name with no such words is reported | 4 of 5 failing test names, 0 of 6 clean ones and 0 of 46 with no line, so 0 of 52 | holds; waits for release 2 |
| *What does Name lead a reader to count on here that is not so?* It gives a belief and a truth. A second look then asks which of the 2 a reader of the name counts on | 4 of 6 failing and 3 of 6 clean names reported | stopped; the rule allowed 1 of 6 clean |

- **Why the second one fell:** the finder gave a belief and a truth for all 12 names and never said *nothing*. So the second look alone had to clear the clean names, and it cleared only 3 of 6.
- **Limit of the first one:** its 4 found names are open, and 4 of them were also in its smoke. 5 failing names are few.

## 5. The final test on documents

The whole skill ran 1 time on 12 documents that no question had read. The numbers join both checks of PF: a name that misleads, and an inner part that no name leads to.

| | PF |
|---|---|
| Due lines found | 9 of 32 |
| Only asked as a question | 1 |
| Clean lines reported | 8 |
| Findings that no line names | 10: 8 called wrong and 2 arguable by an independent reader |

- **On lines that tuned the texts, the same kind of question found 28 to 33 of 34.** So those numbers say little about a new document.
- **A misplaced part is a finding only where no other heading leads a reader to it** (D524 oo). Else the report asks the writer. This form was chosen before the test.
- **1 known cause of misses:** the first question on a misplaced part sees at most 28 words of each part, so a misplaced sentence after them is hidden.
- The flow stands in section 5 of [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md), and the whole test in section 18.

## 6. What release 2 starts from

- **On documents:** the cut at 28 words, and the reading of the text, which the test did not measure alone.

- **Start:** the question on the outcome of a test name, on new test names that nobody has read.
- **Cause of the wrong reports:** a question that asks what a name leaves out or gets wrong finds something for every name, also for a good one.
- **First repair:** the message must show what a judge needs, such as the places that use the name.
- **Do not try again:** another tree, panel or sorter of the stored questions, or a second look at what a reader expects. By D524 (hh) only a new kind of question reopens this.
- **Open for a ruling:** a name that hides skipped entries. The rule is narrower than the book where the name does not promise all of them.

## 7. Where the details stand

- **The rulings:** D524 (hh) and (oo) for release 1, (rr) for the final test, and D521 for the questions on a name, in `docs/records/decisions.md`.
- **The questions and earlier results:** section 5 of [analysis-evidence-of-the-questions.md](analysis-evidence-of-the-questions.md).
- **The flow of today:** section 5 of [architecture-flows-of-the-engine.md](architecture-flows-of-the-engine.md).
- **The single answers and the count scripts** are local and not published. This document keeps their results.
