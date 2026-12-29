---
title: "Analysis: the book's wording for the abstraction model"
type: analysis
author: bmad-agent-analyst
status: draft
created: 2026-12-23
updated: 2026-12-23
sources: [.workspace/reports/2026-12-23-structure-words-count.md, .workspace/plans/2026-12-19-handover-review-any-abstraction.md, plugins/laminar/skills/abstraction-review/abstraction-model.md, plugins/laminar/agents/abstraction-review/, plugins/laminar/skills/abstraction-guide/, .claude/rules/authority.md, .claude/rules/prose.md, .claude/rules/agent-bodies.md, .claude/skills/run-checklist/data/vocabulary.md, .claude/skills/run-checklist/data/book-glossary-slice.md, docs/records/decisions.md]
---

# Analysis: the book's wording for the abstraction model

## Table of Contents

- Summary
- Calls made with no person present
- 1. Does each term stand on a book sentence
- 2. The senses that must not change
- 3. The scope of "everywhere", its cost and a staging order
- 4. The validation
- 5. Risks
- 6. Open questions for the ruling of the maintainer
- 7. What John and Winston should look at

## Summary

The proposal fixes a real defect. The book has no parent and child for abstractions, and the shipped guide today writes sentences such as "Does this part hold a child that is not a part of what the name of this part describes", where the word part names both the abstraction and the verdict of UP1 in 1 sentence. A Haiku judge and a reader whose first language is not English cannot tell the 2 senses apart.

The book grounds 2 of the 4 terms well and 2 only in part. "inner abstraction" and "the visible part of each abstraction" stand in the book. "outer abstraction" does not stand in the book; it is built from the book's pair "The outer name gives context to the inner one". "hidden part" does not stand in the book at all: the book's nouns for the hidden side are internals (the SLAP glossary entry), contents ("hides its contents behind its name") and "the rest stays hidden". "hidden part" also uses the word part, which is the same collision with the UP1 verdict that the proposal bans for the inner abstractions.

The cheapest moment for the rename is now, before phase 2. The 4 generic judges and the extractor have no wording-test record yet (story 10.3 owes it), and no frozen `abstractions.json` exists yet (story 7 writes it in phase 2). A rename after either of these is paid twice. The code review and the design skill are a different matter: their bodies have wording-test records, and the design skill publishes `children` in the shape model of the consumer contract, so a rename there costs A/B runs and a breaking change of a public form.

A check can enforce "always whole" for outer and inner with small code, because the check `words` already has the machinery: it blanks book quotes and code spans, and it holds allowed senses per row. Parent and child are harder: they carry many senses that no pattern can tell apart, so a check can enforce them only by the scope of a path, not by sense.

## Calls made with no person present

- I counted words with `grep -c -F` on the manuscript and `rg` on the tree; every count below says what it counts. Line counts per area come from `.workspace/reports/2026-12-23-structure-words-count.md`.
- I took the sums of the area columns for the 10 rows parent, parents, child, children, childIds, parentId, childId, outer, inner and contents as the size of the rename per area. A line that holds 2 of these words counts twice, so each sum is an upper bound.
- I read the code review only for the senses of these words. I did not decide which code-review bodies change; section 3 lists the candidates.
- I give no recommendation on the open questions, by the brief; where the evidence leans one way, the section says so as evidence.

## 1. Does each term stand on a book sentence

Each quote below returns 1 from `grep -c -F` on the manuscript.

| Term of the proposal | Now in the repository | Book sentence | In the book | What it grounds |
|---|---|---|---|---|
| outer abstraction | parent, `parentId`, piece `parent` | "The outer name gives context to the inner one, so when the outside already names the purpose, the inside does not need to repeat it." (*The Encapsulation Principle*) | the phrase "outer abstraction": 0 | The pair outer and inner for names that hold each other. The phrase itself is the review's own. |
| inner abstraction | child, `childIds`, piece `children` | "That inner abstraction emerges once the module is read as a self-contained, fully encapsulated application" (*Hexagonal Architecture*) | 1 | The phrase verbatim, for the parts inside a module. |
| visible part of the abstraction | the field `boundary` | "Encapsulation produces abstractions in different forms, where the boundary is the visible part of each abstraction and the rest stays hidden behind it." and "each abstraction has a boundary that Chapter 3 defined as its visible part" | "visible part": 2 | The phrase verbatim, as the book's description of the boundary. |
| hidden part of the abstraction | the field `contents` | none | "hidden part": 0 | Nothing verbatim. The book says "the rest stays hidden behind it", "the method body is hidden behind it", "a quality of internals" and "hides its contents behind its name". |

Other book words for the same relations, for the options in section 6:

- "The same operation changes role depending on the enclosing abstraction" (*Single Level of Abstraction*): 1. The phrase "enclosing abstraction" is already a vocabulary row of the code review, with another sense: "The smallest abstraction whose span holds a given line" (`enclosingAbstraction`).
- "references to these nested abstractions" (*Single-Level Fields*): 1. The book also uses nested for open constructs, "a `map` nested inside a `map`", so nested carries a second book sense.
- "holds six classes as peers" (*Hexagonal Architecture*): the word peers stands 4 times, all for the members of 1 folder. It is the book's nearest word for the siblings of the model.
- parent and child: 6 and 4 hits, all for class inheritance (*What Objects Promised (1980-1995)*) and once for a UI component tree, "parent and child components" (*Waste*). None names an abstraction that holds another. The brief said inheritance only; the component tree is a second sense, also not the abstraction sense.
- "abstraction level above" (2) and "abstraction level below" (3) name the levels of a call chain, and the book says "abstraction level is defined by perspective rather than by the code itself". These words do not fit the containment of the tree: the inner abstraction that UP1 fails is a detail, which stands 2 levels below the outer abstraction, not 1. A name of the tree built on levels would state the verdict of UP1 before the judge gives it.

The bare-word rule, a word bare only where its owner names the abstraction, has no book sentence, and it needs none: it is a rule of form of this repository, as prose rule 5 is, and the book rules no JSON keys. The rule that "part" never names an inner abstraction rests on the glossary entry part, "An operation that belongs to what the boundary name describes is a part of the whole". Note that the book itself uses part in a second sense in the glossary entry encapsulation: "Encapsulation is a process of separating a part from others and hiding its details from them". So the ban on part for an abstraction is narrower than the book's own use; it is a rule of form, as the other rules of 1 word for 1 thing are, and not a rule of the review.

Where the proposal goes beyond the book:

- "outer abstraction" is the review's own phrase, built on a book pair. By `.claude/rules/authority.md`, section 3, its vocabulary row must say "the review's own", and no shipped file may call it the book's.
- "hidden part of the abstraction" is the review's own phrase, where the book has 2 nouns of its own (internals, contents). By prose rule 4, a book word means what its entry says; internals is a glossary word, and a row of the review's own never takes it.
- The model's `name` is outside the visible part, while the book counts the name in the boundary: "the variable name is the boundary", "the class name with its public method signatures is the boundary". A field named `visiblePart` beside `name` then holds the visible part without the name. Section 6, question 4.
- The proposal retires "named part", if "never parts for an abstraction" holds beyond the inner abstractions. The vocabulary row named part says "An abstraction that the source names, such as a service, an operation, a table"; it stands on 41 lines of the 2 skills and the 5 bodies of the review of any abstraction. Section 6, question 5.

## 2. The senses that must not change

| Sense | Example | Where | How a check tells it apart |
|---|---|---|---|
| entry boundary, exit boundary, I/O boundary | "the outer edge of the system where data from outside comes in" | glossary, code review, guide | Always a compound with entry, exit or application before it; an allowed sense of the row. |
| boundary as the line around an abstraction | "callers trust the name without crossing the boundary" | book, every skill | Stays the book's word; only the field and the message label change. |
| boundary name | "SLAP uses the boundary name as its anchor" | book, guide | Book compound; an allowed sense. The JSON keeps `name`. |
| parent class, child class of inheritance | "parent and child classes" | code-style, book quotes | Allowed sense "parent class", "child class", "parent type"; book quotes are blanked by the check. |
| inner class, outer class, nested class of a language | "a Java inner class", "the outer name of a nested class" | code review (judge-class, scripts), tests | Allowed senses "inner class", "outer class"; a language word, not the abstraction tree. |
| outer name, inner one | "The outer name gives context to the inner one" | 43 lines "outer name", 8 "inner one", 5 "inner name" in shipped prose | Book phrase; an allowed sense, unless the maintainer rules otherwise (section 6, question 3). |
| child of a folder | "each child of the folder", `childCount`, the shape model `children` | code review (judge-module, 71 hits), design skill | Not separable by pattern; the book reads a folder as an abstraction that "hides its contents behind its name", so this is arguably the abstraction sense at module scale. Section 6, question 6. |
| parent folder, `path.parent`, `parents[2]` | Python and Node path code, row parent folder | scripts and tests of the maintainer skills | Identifier forms of a language; allowed names `[JavaScript]` or a Python allow list. |
| parent commit | "first parent" | git skills and the guard | Allowed sense "parent commit", "first parent". |
| parent key of a configuration | "the parent key of a configuration key is its outer name" | judge-variable | YAML nesting; an allowed sense or a rename, by question 6. |
| `Kind: inner` of a boundary path | `inner` or `entry` | judge-validate-at-the-boundary | A code span; the check blanks code spans. |
| "Contents:" of a file | the contents line under each title | every rules file, skill and reference | The line starts with "Contents:"; an allowed sense "Contents:" at the start of a line, or the check leaves out that line kind, as `LongSentences` already does. |
| Table of Contents in a fixture | "## Table of Contents" | 11 lines in the eval fixtures `document.md` | A fixture is source under review and never changes; its words are data, and a fixture is outside the scope of the check. |

Does "boundary" stay the book's word for the line while the field becomes `visiblePart`? The evidence says yes. The book uses boundary for both: the visible part ("the boundary is the visible part") and the line ("separated from others by a boundary you can trust", "crossing the boundary"). The vocabulary row boundary today means the line: "The line around an abstraction that hides its details and shows callers only what its name promises". The field `boundary` holds a stated text, "what the part promises, exposes or is for", so the field uses the second sense. Prose rule 4 says: "Where this repository needs a second sense of a book word, it takes another word." The rename of the field to `visiblePart` follows that rule, and boundary keeps 1 sense in the repository. The glossary entry interface also supports it: "Not the book's noun for the visible part of an abstraction"; visible part is the book's own description, not a new noun such as interface.

## 3. The scope of "everywhere", its cost and a staging order

Size per area: the sum of the 10 word rows of the count report (an upper bound of lines), and what each area holds.

| Area | Lines | Holds the abstraction sense | Cost of the change | Paid runs |
|---|---:|---|---|---|
| 1a scripts of the review of any abstraction | 140 | Yes: keys `parentId`, `childIds`, pieces `parent`, `children`, `listSegmentsOfTheChildren`, `AnswerChecks`, `JudgeAnswers`. Not `RunFolders.mjs` (3, folder sense) and part of `FrontmatterFields.mjs` (YAML nesting). | Code and unit tests; 1 concern. | None |
| 1b model and reference | 23 | Yes | Prose. | None |
| 2 guide, 6 files | 46 | Yes; also "named part" | Prose; the `guide` sentence of each check stays byte for byte with its declaration (check `guide-records`). | None now; the 1-round runs of phase 2 read the new text. |
| 3 the 4 judges and the extractor | 48 | Yes: labels, `sends`, `requires`, answer key `evidence.children[].childId`, extractor output keys `parent`, `boundary`, `contents` | Prose and frontmatter; the hashes change. | None extra, because story 10.3 owes the first wording record of each. |
| 4 workflows | 5 | Yes (`childId` in the judge workflow) | Code. | None |
| 5a eval cases | 76 | Yes in `expected-abstractions.md` (column Parent, 11 files) and in `expected.md` lines that copy a rule of a body word for word (such as "A child is judged only against the name of this abstraction"); no in the fixtures (11 Contents lines). | Text; each expected line must follow its body sentence in the same commit. | None now; no frozen file exists yet. |
| 5b grade scripts | 22 | No: `grade-design.mjs` (17 child, 5 children) reads the shape model of the design skill. | Only with question 6. | None |
| 6s other shipped skills | 768 | Mostly no: the design skill (271 lines in 44 files, the folder `children` of the shape model), the code review (324 lines in 76 files, folder children and language senses), code-style (16, mostly "outer name" of the book). | Large; the shape model `children` is a row of the consumer contract, so a rename is a breaking change of a public form and needs the version move. | See below. |
| 6a code-review bodies | 64 | judge-module (71 hits: child of a folder), judge-variable (18: parent key, outer name, inner name), judge-class (6: outer name, nested class), judge-method (7: inner function, nested), judge-validate-at-the-boundary (8: `inner` kind, book quote "inner methods"), judge-type-per-variant (2: parent type, inheritance sense) | Prose of bodies with records. | 1 to 5 A/Bs, by question 3 and 6. |
| 7 rules and maintainer skills | 1099 | Partly: the vocabulary rows, the run-eval reader `ExpectedAbstractionsTable.mjs`, the tests of the review of any abstraction (`childIds` 42, `parentId` 29). Most hits are Python and Node path code (`.parent`, `parents[2]`) and test names of the code review. | Code and tests; the rows first. | None |
| 8 tickets of the initiative | 499 | Yes in the open stories of phase 2; history in the done ones. | Text. The records are never a source of rules, by AGENTS.md. | None |

The A/B cost of the code review: the 8 records under `.claude/skills/test-agent-wording/records/` state costs from $1.65 to $11 per A/B. If judge-module alone changes, the estimate is $2 to $11. If judge-module, judge-variable, judge-class, judge-method and judge-validate-at-the-boundary change, it is $10 to $55, as 5 A/Bs that start together need a go where `runsAtOnceNeedGo` is true. The shared block that quotes "the boundary is the visible part of each abstraction" stands in 8 code-review bodies and is a book quote, so it does not change.

A staging order, cheapest and most certain first:

1. The rulings and the vocabulary rows: new rows for the chosen terms with their source (book or the review's own), the retirement of parent and child in the abstraction sense, and the status `rename release` that the vocabulary already defines for "a ruled word whose shipped uses change in the rename release". The retired row visible part (`countVisiblePartsOfTheItem`, retired 2026-12-18) holds the words "visible part" today, and "Each word has only 1 row", so its word cell must change first.
2. The mode "always whole" of the check `words`, with its tests, as an advisory class first, so its first run counts the hits at no model cost.
3. The abstractions file, the pieces, the CEL names, the message labels and the answer keys, in the scripts and workflows of the review of any abstraction, with their tests and `ExpectedAbstractionsTable.mjs` of run-eval.
4. The 4 judge bodies and the extractor, in the same change as the `expected.md` lines that copy their sentences, before story 10.3 writes their first wording records.
5. The guide and the model file.
6. The `expected-abstractions.md` tables of the 11 cases and the README of the evals, before story 7 writes the frozen files.
7. The open stories of phase 2 that name the old words; the done stories stay as history.
8. The class of the check moves from advisory to defect for the scope of steps 3 to 6.
9. A separate track after the first release, only by question 6: the code review bodies (paid A/Bs), the design shape model (consumer contract and version move) and code-style.

Steps 1 to 8 cost no model run. Step 9 is the only paid step, and it is optional for the goal of the first release.

## 4. The validation

What the check `words` does today: it reads only the shipped prose (`plugins/laminar/agents/**/*.md`, `plugins/laminar/skills/**/*.md`, `README.md`) and the readmes of the evals. It blanks fenced code, frontmatter, code spans and every double-quoted span that the manuscript holds on 1 line, so book quotes never trigger it. The class `bare-compound-word` reads a row tag `compounds <A> and <B>` and allows a bare word after the first compound in a file that holds only 1 compound. Allowed senses of a row are left out before the search.

How "always whole" fits: a second tag, such as `always whole <compound>`, which reuses the same search with no first-use allowance: every bare use of outer or inner that is not inside "outer abstraction" or "inner abstraction" and not inside an allowed sense is a hit. The change is about 1 flag in `CompoundWords.mjs`, 1 tag in `VocabularyTable.mjs`, and tests. The same tag can hold "visible part" and "hidden part" with their whole forms, if question 2 keeps them.

What it cannot see:

- Parent and child by sense. A row item that ends with `(for <a sense>)` is not checked, because no pattern can see the sense. The only enforceable form is a scope of paths: retire bare parent, child and children in the prose of the review of any abstraction, its guide and its 5 bodies, and as identifiers in its scripts, with allowed names for the folder and path senses. Outside that scope a sense-qualified row records the rule, and the review of a change holds it.
- The maintainer files. The check reads no `.claude/rules`, `.claude/skills/**/*.md`, `AGENTS.md`, tickets or `expected-abstractions.md` today, and prose rule 1 says so on purpose. "Validated everywhere" needs new scopes, and each scope brings its own other senses (area 7 has 1099 lines, most of them path code and code-review tests).
- JSON keys and CEL names. These are better checked by the step `abstractions`, which already refuses a key the form does not name, and by the reader of the check declarations, which stops on a declaration out of form. A key `parentId` in a hand-written file then fails with its name at no cost.
- Code identifiers. The vocabulary already has the tag `[scripts]` and a retired-words test with allow lists (`BOOK_SENSE_NAMES`, `JAVASCRIPT_NAMES`); the identifiers of the abstraction-review scripts fit that test with a path scope.

The hits a strict mode on outer and inner meets today in shipped prose, outside book quotes and code spans (phrase counts by `rg`): outer name 43, inner one 8, inner name 5, outer class 3, outer call 3, inner methods 3, inner function 2, inner code 2, inner call 2, and 1 each of outer type, outer layout, outer exception, outer edge, outer classes, inner steps, inner step and inner check. Each phrase must become an allowed sense or a rewrite before the class blocks; about 20 lines are other senses or need a ruling, and "inner methods" and "inner function" are arguably the abstraction sense.

What a false alarm costs: the class is a defect, so the commit gate refuses the commit until a clean stamp. Each false alarm costs 1 run of the checklist (3 to 4 minutes), 1 allowed sense in a vocabulary row (a separate concern and commit), and a reason the reviewer must read. An advisory class costs nothing at the gate but is easy to ignore. The order in section 3 runs the class as advisory until the first count is 0 in its scope.

## 5. Risks

- Haiku and longer labels. The labels grow from "Parent:" to "Outer abstraction:", "Children:" to "Inner abstractions:", "Boundary:" to "Visible part:" and "Contents:" to "Hidden part:". That is 1 to 3 tokens per label, and "Visible part:" repeats on each inner abstraction line, so a message of a few hundred tokens grows by well under 5 percent. The length is not the risk. The risk is the reading: a Haiku UP1 judge could judge an inner abstraction against the outer abstraction instead of the judged one, because the word abstraction now stands in 3 labels. The UP1 body says "A child is judged only against the name of this abstraction"; its new form must keep that sentence clear. Only the runs of phase 2 measure it, and they run once whatever the words.
- "Hidden part:" on text the judge must read. In a document every line is visible to the reader, and the body asks the judge to read it; the label says the text stands behind the boundary, not that the judge must not read it. A body sentence may need to say so.
- part in 2 senses. "visible part" and "hidden part" use part as a plain word, and UP1 returns `part` or `detail`. A UP1 judge reads `answer: part` beside labels that hold part. The book itself writes "visible part", so the visible side has ground; the hidden side has a book alternative.
- The answer schema. `evidence.children[].childId` becomes a new key of the structured output; `AnswerChecks.mjs` and `JudgeAnswers.mjs` read it, and the flip measure of run-eval compares it across runs (`flip-measure.test.mjs`). Results stored before the rename cannot be compared with results after it, unless the reader maps the old key. No paid result of the new engine exists yet, so the cost is 0 if the rename lands first.
- The frozen files and the expected-abstractions form of phase 2. The frozen `abstractions.json` of each case is not written yet, and the `expected-abstractions.md` tables have 11 files with a column Parent. The version of the abstractions file is 2, and the step refuses another value; a rename of keys is a version 3, or a change of version 2 before any file of it is kept. If phase 2 starts first, every frozen file and every stored result needs a migration.
- The ids. The ids hold no parent or child word, so they stay the same.
- Expected lines that copy a body. An `expected.md` "Rule:" line copies a body sentence word for word; a body that changes alone breaks its eval lines.
- The rulings that use the old words, such as D426 ("Each level of nesting is 1 level inside its own parent") and D511 ("its parent or its relations of 1 type"), stay in the record as written, because the record is history and no source of rules.
- The siblings. The model defines "The siblings of an abstraction are the other children of its parent", and the epic of belonging with siblings plans on this word. With parent and child gone, sibling has no pair; the book's word is peers. The new terms need a ruling on this word too (question 7).
- Scope growth. "Everywhere" over the design skill and the code review touches a public contract and paid bodies for a sense that their users read as folder structure. If it joins the first release, it puts paid A/Bs and a version move on the path of the release gate.

## 6. Open questions for the ruling of the maintainer

### Question 1: the names of the tree

| Option | Book ground | Collisions |
|---|---|---|
| A. outer abstraction / inner abstraction (the proposal) | "inner abstraction" verbatim; "The outer name gives context to the inner one" | Bare outer and inner have language senses (inner class) and book phrases (outer name). |
| B. enclosing abstraction / inner abstraction | "the enclosing abstraction" verbatim, "inner abstraction" verbatim | The row enclosing abstraction of the code review holds another sense; 1 of the 2 must change. |
| C. enclosing abstraction / nested abstraction | both verbatim | nested also names nested open constructs in the book; the row collision of B. |
| D. parent / child (today) | none for abstractions | The book's inheritance sense; the user's objection. |

The JSON and a message under option A, with a shop example, are in question 2.

### Question 2: the names of the 2 sides, and the JSON form

| Option | Visible side | Hidden side | Book ground of the hidden side |
|---|---|---|---|
| A. the proposal | `visiblePart`, "visible part of the abstraction" | `hiddenPart`, "hidden part of the abstraction" | none; part collides with the UP1 verdict |
| B. book nouns | `visiblePart` | `internals`, "the internals of the abstraction" | glossary SLAP: "a quality of internals" |
| C. keep the hidden field | `visiblePart` | `contents`, "the contents of the abstraction" | "hides its contents behind its name"; collides with the "Contents:" line of files |

1 abstraction before:

```json
{ "id": "design:/order-service/order/discount-value", "tree": "design", "type": "generic-abstraction",
  "name": "discountValue", "namePlace": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 41, "toLine": 41 },
  "parentId": "design:/order-service/order", "childIds": [],
  "boundary": { "text": "the percentage off the order total, or a fixed amount in cents when the coupon type is FIXED", "place": { "...": "..." } },
  "contents": { "text": "...", "place": { "...": "..." } },
  "limits": [], "partial": false, "places": [ { "...": "..." } ] }
```

1 abstraction after, under option A of questions 1 and 2:

```json
{ "id": "design:/order-service/order/discount-value", "tree": "design", "type": "generic-abstraction",
  "name": "discountValue", "namePlace": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 41, "toLine": 41 },
  "outerAbstractionId": "design:/order-service/order", "innerAbstractionIds": [],
  "visiblePart": { "text": "the percentage off the order total, or a fixed amount in cents when the coupon type is FIXED", "place": { "...": "..." } },
  "hiddenPart": { "text": "...", "place": { "...": "..." } },
  "limits": [], "partial": false, "places": [ { "...": "..." } ] }
```

The declaration of the UP1 judge, before and after:

```yaml
sends: [abstraction, parent, children]
requires: "has(abstraction.name) && size(children) >= 1 && !abstraction.partial"
```

```yaml
sends: [abstraction, outerAbstraction, innerAbstractions]
requires: "has(abstraction.name) && size(innerAbstractions) >= 1 && !abstraction.partial"
```

1 message of UP1 before, as `MessageText.mjs` prints it:

```text
Check: UP1, Unnamed Part Failure
Question: "Does each operation belong to what the name describes?"

Abstraction: design:/order-service/checkout-flow
Name: Checkout flow
Boundary: [orders-architecture.md:51-51] How a customer pays for the cart and gets a receipt
Contents: [orders-architecture.md:52-58] Cart check, Payment, Receipt font size
Partial: no

Parent: design:/order-service
Name: Order service

Children:
- design:/order-service/checkout-flow/cart-check | Name: Cart check | Boundary: [orders-architecture.md:53-53] checks the stock and the prices of the cart
- design:/order-service/checkout-flow/payment | Name: Payment | Boundary: [orders-architecture.md:55-55] charges the card of the customer
- design:/order-service/checkout-flow/receipt-font-size | Name: Receipt font size | Boundary: [orders-architecture.md:57-57] 11 pt in the receipt PDF

Lines:
orders-architecture.md:50: ## Checkout flow
...
```

The same message after:

```text
Check: UP1, Unnamed Part Failure
Question: "Does each operation belong to what the name describes?"

Abstraction: design:/order-service/checkout-flow
Name: Checkout flow
Visible part: [orders-architecture.md:51-51] How a customer pays for the cart and gets a receipt
Hidden part: [orders-architecture.md:52-58] Cart check, Payment, Receipt font size
Partial: no

Outer abstraction: design:/order-service
Name: Order service

Inner abstractions:
- design:/order-service/checkout-flow/cart-check | Name: Cart check | Visible part: [orders-architecture.md:53-53] checks the stock and the prices of the cart
- design:/order-service/checkout-flow/payment | Name: Payment | Visible part: [orders-architecture.md:55-55] charges the card of the customer
- design:/order-service/checkout-flow/receipt-font-size | Name: Receipt font size | Visible part: [orders-architecture.md:57-57] 11 pt in the receipt PDF

Lines:
orders-architecture.md:50: ## Checkout flow
...
```

The answer of the judge, before and after:

```json
{ "evidence": { "children": [ { "childId": "design:/order-service/checkout-flow/receipt-font-size", "answer": "detail", "serves": "the receipt" } ] }, "result": "fail" }
```

```json
{ "evidence": { "innerAbstractions": [ { "innerAbstractionId": "design:/order-service/checkout-flow/receipt-font-size", "answer": "detail", "serves": "the receipt" } ] }, "result": "fail" }
```

1 public signature of the scripts, before and after:

```js
export function listSegmentsOfTheChildren(children)
```

```js
export function listSegmentsOfTheInnerAbstractions(innerAbstractions)
```

### Question 3: are "outer name" and "inner one" allowed senses

The book writes "The outer name gives context to the inner one", and the shipped prose writes "outer name" on 43 lines, most of them in code-review bodies with records. Option A: allowed senses, because they are book words for names, not for abstractions; no code-review body changes for them. Option B: every outer and inner stands with the word abstraction, so "outer name" becomes "the name of the outer abstraction"; this touches judge-variable, judge-class and code-style and costs A/Bs.

### Question 4: the name and the visible part

The book counts the name in the boundary. Option A: `name` stays apart, and the row of the visible part says "the visible part of the abstraction besides its name". Option B: the name moves into the visible part, as `visiblePart.name` and `visiblePart.text`, which changes every piece and every CEL path such as `has(abstraction.name)`. Option A changes less; option B follows the book's sentence word for word.

### Question 5: "named part" and the other uses of part for an abstraction

The guide and the bodies write "named part" on 41 lines for an abstraction that the source names, and the vocabulary row named part defines it so. Option A: retire named part and write abstraction, or "named abstraction", so that part means only the UP1 verdict in the 2 skills; this rewrites the guide sentence "Does this part hold a child that is not a part of what the name of this part describes". Option B: keep named part, with the book's own use in "separating a part from others" as ground, and ban part only for the inner abstractions, as the proposal says. The evidence of the collision is the guide sentence above, which holds both senses in 1 sentence.

### Question 6: the reach of "everywhere"

Option A: the review of any abstraction, its guide, its evals, its maintainer scripts and tests, its rows and its open tickets, before phase 2; no paid run. Option B: A, and later the code review and the design skill, as their own track: judge-module and up to 4 more bodies by A/B ($2 to $55), the shape model `children` of the consumer contract with a version move, and code-style. Option C: A and B together before the first release. The question under B and C is whether a child of a folder is an inner abstraction; the book reads a folder as an abstraction that "hides its contents behind its name", so the sense fits, but the users of the design skill read the shape model as a folder tree.

### Question 7: the siblings

The model and the epic of belonging with siblings use siblings, defined through parent and children. Option A: "the other inner abstractions of the outer abstraction", always whole. Option B: peers, the book's word for the members of 1 folder ("holds six classes as peers"), with its own row. Option C: keep siblings with a new definition through the outer abstraction.

### Question 8: the class of the check

Option A: defect from the start in the scope of section 3, steps 3 to 6. Option B: advisory until its count is 0 in that scope, then defect. Option C: defect in the scope of the review of any abstraction and advisory everywhere else.

## 7. What John and Winston should look at

John (product: the goal of the 1-round review, the release gate):

- Whether the rename lands before phase 2, so story 10.3, story 7 and the 1-round runs of OKR-10 measure the new words once and are not paid twice.
- Whether "everywhere" (question 6) belongs to the first release at all: options B and C put paid A/Bs and a version move of a public form beside the release gate of D510, for a sense that the 1-round goal does not need.
- Whether the words of the guide, the file the architect reads, are clearer with the new terms for the architect agent of the 1-round goal, using the guide sentence of section 1 as the test case.
- The stories of phase 2 that must change their words (section 3, step 7), and a story for the check of section 4.

Winston (architecture: the model, the pieces, the checks):

- Questions 1, 2 and 4: the JSON keys, the pieces, the CEL names, the message labels and the answer keys as 1 form, and whether it is version 3 of the abstractions file or a change of version 2 before any file of it is kept.
- The rows of the vocabulary: the source of each term (book or the review's own), the collision with the row enclosing abstraction, the retired row visible part, and the siblings (question 7).
- The design of the mode "always whole" in `CompoundWords.mjs` and `VocabularyTable.mjs`, its allowed senses from section 2, the path scope for parent and child, and where the step `abstractions` and the reader of the check declarations already refuse an old key.
- The risk to the Haiku judges of 3 labels that hold the word abstraction, and of part in a label beside the UP1 answer `part`, and whether a body sentence must guard it.
