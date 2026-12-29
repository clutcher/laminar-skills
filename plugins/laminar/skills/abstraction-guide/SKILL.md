---
name: abstraction-guide
description: "Gives the design guidance of the book Laminar Software Design for any named whole that is written or changed, such as a solution design, a technical document, an API or GraphQL schema, a data model, a folder tree, a plan of work or a floor plan, as questions that a writer asks of the own draft. It covers what a boundary hides, leaks, parts and names, 1 owner for each decision and each fact, valid states, the reason of a choice, types and contracts, failures and waste. Use it before you write or update a document, a design or a plan that names abstractions, before you decide who owns a rule, a status or a fact, and when you fix a finding on a document from the skill review of the plugin laminar. It is not a review and reports no findings."
---

# The guide for any abstraction

This guide holds questions for your own draft, each with the reason of the book *Laminar Software Design*. The skill `review` of this plugin reviews the finished text. It reviews 1 document by its review by failure, or by its judges where the user asks for them. It reviews code and a folder of documents by its judges. Each asks only some of these questions, so a review that finds nothing gives no answer to the others.

Contents: 1. The words · 2. Why names and structure matter · 3. The questions and the order of work · 4. The last step · 5. Which file to read · 6. What this guide leaves open

3 labels stand after a question, a sentence or a paragraph:

- *(extension)*: the book says it about software or about decisions, and we use it for more.
- (not asked by the review): the review by failure does not ask this question, so you answer it yourself. The judges of the skill `review` ask some of these questions of code, of a schema and of a folder of documents, and of 1 document where the user asks for them.
- (a reading): our reading of the book, and no sentence of it. At the end of a paragraph or a list item, it holds for each sentence there that is no quote. Before a list, it holds for the whole list.

## 1. The words

- **Design:** "the activity of creating abstractions and defining the resulting abstraction levels."
- **Abstraction:** "a simplified representation of something, with a boundary that exposes what is relevant and hides the rest." A car, a shop, a service, an operation and a section of a document are abstractions. An inner abstraction stands directly inside another one.
- **Abstraction level:** "the degree of detail at which something is represented, where higher abstraction levels show less detail and more intent."
- **Boundary:** it "exposes what is relevant and hides the rest", and others see its name first.
- **Part and detail:** a part belongs to what the name describes. A detail belongs to 1 of the parts. The kitchen is a part of an apartment, and the sink is a detail of the kitchen. *Belongs to* never means *is owned by* here: an apartment is no part of the family that bought it (a reading).
- **Encapsulation:** "a process of separating a part from others and hiding its details from them." It draws the boundary.
- **Single level of abstraction (SLAP):** "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts." It decides what stands inside.
- **Leak:** "a detail that leaked outside a boundary".
- **Shape:** the set of the fields of a thing (a reading).
- **Owner:** the 1 abstraction that makes a decision or keeps a fact, and not the person who has a thing. All others use its answer and do not work it out again (a reading).

The questions are the same for a field, a service, a plan and a whole system: "What changes across scales is the expertise required to evaluate each abstraction level, not the activity itself."

A design has several abstraction levels, and each has its own operations. 1 of them can take care of a rule for all, where every request passes it. So never judge the operation of an inner abstraction alone (a reading).

## 2. Why names and structure matter

A design can work with a bad name or a bad structure, and each person who reads it later still pays:

- **A part with no name:** "That work has to be done again by every reader, and again by the same reader who comes back to it later." Experience does not end it: "only naming the part in the code eliminates it."
- **A name that does not predict:** "When readers do not trust a name, they navigate into the implementation every time, which turns the boundary into an obstacle rather than a help."
- **A bad grouping:** the book shows a module that costs less to read after a better one, "yet no file is new and no behavior changed: the gain comes from arrangement alone."
- **The next change:** "These costs compound rather than stabilize over time, because degraded code makes every subsequent change harder".

So repair a wrong name, a wrong structure and a part with no name like a wrong rule. A layout that you would have chosen in another way is no failure where it passes the questions, because "the detection questions, not the wording of any rule, decide each case".

## 3. The questions and the order of work

A design has 3 qualities:

- **Simple:** readers "can build a complete mental model fast". The table below holds its questions.
- **Correct:** it does what people intend, also where nobody wrote it down *(extension)*. Its questions stand in `references/any-abstraction/owners.md`, `references/any-abstraction/states-and-values.md`, section 2 of `references/any-abstraction/acts.md` and `references/any-abstraction/failures-and-cost.md`.
- **Fast enough** for its purpose *(extension)*. Its questions stand in `references/any-abstraction/failures-and-cost.md`.

A reader predicts from names, groups what belongs together and holds only a few things in mind: "hidden details cost nothing while visible ones take a slot." "Do I need to re-read to understand this abstraction?" (not asked by the review) A yes says that something is not simple. A no says nothing yet, so ask the question of each of these 6 failures. The book orders them "from most damaging to least", so look for the first one first, and repair each one that you find. Each does harm, also the last one, which the book calls "still worth detecting". Read *code* as your draft, and *operation* as each entry, also one of an answer or of an input.

| Failure | What it costs | Question of the book | What repairs it |
|---|---|---|---|
| Incomplete mental model | "Causes wrong changes with high confidence": somebody changes 1 copy and misses the others | "Does the decision I am changing live in any other place?" | Encapsulation: 1 owner, section 1 of `references/any-abstraction/owners.md` |
| Prediction failure | "Forces model revision after reading": the reader learns something wrong and must replace it | "Does my prediction from the name match what happens inside?" | Encapsulation with an accurate name, section 3 of `references/any-abstraction/names.md` |
| Working memory overload | "Slows comprehension and blocks reasoning" | "Are there too many things in this code to hold in mind at once?" (not asked by the review) | Encapsulation: hide more, section 1 of `references/any-abstraction/boundary.md` |
| Compression failure | "Keeps operations as separate items": nothing groups, so each line is read alone | "Does this code group into recognizable steps, or does every line demand equal attention?" (not asked by the review) | SLAP: name the groups, section 3 of `references/any-abstraction/parts.md` |
| Unnamed part failure | "Drops compression to the slow path": each reader works out the missing name, each time | "Does each operation belong to what the name describes?" | SLAP: name the part, section 1 of `references/any-abstraction/parts.md` |
| Open construct overload | "Takes memory slots that cannot be freed": a condition inside a condition is held open to its end | "Am I holding too many open constructs to read this line?" (not asked by the review) | SLAP: name the second condition, section 3 of `references/any-abstraction/parts.md` |

The book gives the order of the choices: "Readability first, then Flexibility, then Performance." Correctness runs beside all 3. So work in this order:

1. List the things that the work deals with, each with 1 name by sections 1 and 2 of `references/any-abstraction/names.md`, and mark what exists already. Then name the parts of the whole and the things beside it, by sections 1 and 2 of `references/any-abstraction/parts.md`.
2. For each part and each thing beside it, write what it hides and what it shows, by sections 1 and 2 of `references/any-abstraction/boundary.md`, and its acts, by section 1 of `references/any-abstraction/acts.md`. Write which decisions, facts and states it owns, by `references/any-abstraction/owners.md` and `references/any-abstraction/states-and-values.md`. Then do the same inside each part that others will build from your text.
3. Walk through 1 normal case and 1 case that goes wrong, with what people do in it. Note each leak, by section 2 of `references/any-abstraction/boundary.md`, and what the one who waits gets and what everybody expects, by sections 1 and 2 of `references/any-abstraction/failures-and-cost.md`. Write the result that you expect in each case, by section 5 of `references/any-abstraction/failures-and-cost.md`.
4. Prepare for the change that you expect, by section 3 of `references/any-abstraction/boundary.md`, and then look for waste, by sections 3 and 4 of `references/any-abstraction/failures-and-cost.md`.
5. Write the details, in software by the files under `references/software/`, and the reason of each choice that had a real alternative, by section 4 of `references/any-abstraction/boundary.md`.
6. Ask the questions of the table, and those of the files, of each abstraction. Do it again after each change, because "The same questions that find the original failure also verify whether the fix introduced a new one".
7. Do the last step, in writing.

## 4. The last step

**Does each thing in the draft earn its place?** (not asked by the review) A finished draft holds too much and too little, and its writer sees neither without a list. So write a list of each act, each abstraction and each single fact that the draft shows, and leave none out. Beside each outermost thing and each closed set, write first what the brief calls it and what somebody does with it. Where the name only repeats the brief, ask section 2 of `references/any-abstraction/names.md` again. Then write beside each thing what it does that nothing else there does (a reading):

- It hides something, such as a rule, a limit or the way of another system.
- It names a thing or an act that the business knows, values that people know as 1 thing, or a part that the reader would else have to find.
- It keeps out a wrong state by its shape, and something checks that shape.
- It carries a fact that somebody needs and that stands nowhere else. This earns the fact a place in the draft, but not in whatever answer is nearest: sections 1 and 2 of `references/any-abstraction/parts.md` ask where it belongs.

What has none of these goes out of the draft, because "over-extraction is itself a simplicity failure", and "readers pay navigation cost through depth that hides nothing they would not have understood directly." A folder with the name of its 1 sheet does none of them (a reading).

These answers do not count (a reading):

| What stands beside it in your list | Why it does not count |
|---|---|
| Only that the brief names it | That is a want, and something in the draft may serve it already |
| It changes 1 detail of a thing, such as its title | The act that changes the thing takes the detail too: section 1 of `references/any-abstraction/acts.md` |
| It is 1 case of a thing, such as a payment that failed | It earns a shape of its own only by section 1 of `references/any-abstraction/states-and-values.md`. Else it is a value in 1 shape for all |
| It counts or repeats what stands in the draft already, such as the values of a set | The reader sees it there. Only a reason of performance lets a count or a picked part stand: section 2 of `references/any-abstraction/owners.md` and section 1 of `references/any-abstraction/states-and-values.md` |
| It holds a number, a text or a yes or no, also where a rule stands behind it | That is only its form. Say which idea it names: section 2 of `references/any-abstraction/names.md` and section 1 of `references/any-abstraction/states-and-values.md` |
| It holds what somebody asks for at the same moment or with the same input | Each answer stands on its own, and each fact on the thing that it describes: sections 1 and 2 of `references/any-abstraction/parts.md` |
| It explains the thing beside it | In software, the name or the structure says it: section 2 of `references/software/types.md` |

**Can each want of the brief be met?** (not asked by the review) Now read the brief again. Beside each want, write what in the draft serves it. A want with nothing beside it is missing. A want needs no thing of its own: who wants to know how many guests come can count the names on the list, where the list is whole (a reading).

Look also for what the brief forgot: a limit, a unit, a refusal, who does something, or what happens when no answer comes. Put what is missing into the draft, and do step 6 for it (a reading).

## 5. Which file to read

**For a whole design, read each file under `references/any-abstraction/` before you name the first part, all of them, and for software also each file under `references/software/`. For a small change, read the files that the second table names for it, and else the file of its question.**

| File | What you decide with it |
|---|---|
| `references/any-abstraction/parts.md` | What exists on its own, what its parts are, what stands beside it, and where to stop |
| `references/any-abstraction/boundary.md` | What it hides and shows, which change to prepare for, and why |
| `references/any-abstraction/names.md` | What each thing, act and fact is called, and in which language the text is written |
| `references/any-abstraction/acts.md` | What its acts are, and what an act answers |
| `references/any-abstraction/owners.md` | Who owns a rule or a fact |
| `references/any-abstraction/states-and-values.md` | Which states and values are possible, and who may change them |
| `references/any-abstraction/failures-and-cost.md` | What happens when it goes wrong, what the work costs, and how somebody knows that it is right |
| `references/software/types.md` | What a type holds, what it is called, and what checks its states |
| `references/software/operations.md` | What an operation takes, answers and is called, and how a list is asked for |
| `references/software/apis-and-modules.md` | What an API, an event, a module and a class show of what stands behind them |
| `references/software/failures-and-io.md` | What happens inside when something fails, and how few requests the work needs |

| Small change | Files under `references/any-abstraction/` | Files under `references/software/` |
|---|---|---|
| A new field or type | `parts` for its place, `names`, `owners`, `states-and-values` for its values | `types` |
| A new act | `acts`, `parts` for what it takes, `names`, `owners`, `states-and-values` | `operations` |
| A list or a search | `boundary`, `parts`, `names`, `owners`, `failures-and-cost` | `operations`, `failures-and-io` |
| An event | the files of a new type, and `failures-and-cost` for who learns it when the event never arrives | `types`, `apis-and-modules` |
| A call to another system or to stored data | `boundary`, `failures-and-cost` | `failures-and-io` |
| A rule or a status | `owners`, `states-and-values` | `types` where a type holds the status |
| A name | `names` | `types` for a type, `operations` for an operation |

The last step of section 4 is asked of a small change too. For an abstraction that is no software, each question of `references/any-abstraction/owners.md`, of `references/any-abstraction/states-and-values.md` and of section 2 of `references/any-abstraction/acts.md` is an *(extension)*. A design with no software opens no file under `references/software/`. Read `references/checks-of-the-review.md` with the finished text, and when you fix a finding of the review by failure. A finding of the judges has no id there. Look up the name of its failure in the table of section 3, and for a finding on correctness or performance open the files that section 3 names for this quality.

## 6. What this guide leaves open

A design needs nothing from the other skills of the plugin laminar: `design` plans 1 change of code down to its methods, and `code-style` holds the rules for the code itself. Of a name, only the spelling, such as its capital letters, is left to the project. Which word to take is asked here. The status code of a failed answer, such as 404, and which inputs come with each request, are left to the project too.

The book does not settle these points, so decide them yourself. Ask the questions of this guide of each name and each part that you choose for them, also where you take a usual form:

- 2 people or 2 requests that change the same thing at the same moment, apart from values that never change
- the order of a release, and the data that exists before it
- who may do an act, and personal data
- versions, which value says where a part of a long list starts, such as a number or a mark, and a request that is sent again
- the cost of running it, and the way back after a bad release

Where the brief leaves a business rule open, ask. Where nobody can answer now, write your guess and call it a guess (a reading).
