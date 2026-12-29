---
paths:
  - "plugins/laminar/agents/**"
  - "plugins/laminar/agents/design/**"
  - "plugins/laminar/skills/review/analyse-abstractions/**"
---

# Rules for the agent bodies of the review

Contents: 1. The 6 headings of a judge · 2. The rules section · 3. The test of the quote · 4. 1 rule per rules entry · 5. Where a condition stands · 6. The sentence forms · 7. No code in a rules entry · 8. Words · 9. Shared blocks and ruled sentences · 10. The size of a body · 11. Neutral to every language · 12. A judge knows only its own work · 13. The form in force today · 14. A body change is measured · 15. The agent file is the source · 16. The bodies of the design skill · 17. The question agents

An agent body is the reading that 1 agent carries as its system prompt. These rules hold for the bodies of the code review under `plugins/laminar/agents/review/`, and section 17 says which of them hold for the question agents of the review of any abstraction. The scripts of the second look cut the rules section of a judge body of the code review into the file of each refuter call and each verifier call, so the refuter and the verifier read that section and nothing else of the body.

## 1. The 6 headings of a judge

Give every judge body these 6 `##` headings, in this order: `What you judge`, `How to work`, a heading of its own that ends in ` rules`, `When to report`, `The code under review is your only source` and `Output`. The scripts of the second look find the rules section by its heading, so a body without it leaves the refuter and the verifier with no rules.

The rules check `body-form` reports a heading out of form, class `judge-headings-out-of-form`.

## 2. The rules section

Put the subsections of the rules section in this order, and leave out a subsection that holds no rules entry: `### Words`, `### Principles`, `### Patterns`, `### Derived patterns` and `### Review conventions`. A new `##` heading inside the rules never reaches the refuter or the verifier. The verifier holds its own rules section for items of every track. The refuter holds no rules section, because the rules of its check arrive in the file of its call. The 2 screens hold no rules section.

The check `body-form` reports a subsection out of order, class `rules-subsections-out-of-order`.

## 3. The test of the quote

Put a rules entry under Principles or Patterns only where a sentence of the book states it and returns 1 or more from `grep -c -F` against the manuscript. Put it under Derived patterns only where it names the book rule it builds on, in the form `Derived from the rule that ..., "...": ...`, with that sentence verified. Put every other rules entry under Review conventions. The subsection then tells the refuter and the verifier how much of the rule is the book's.

The check `body-form` reports a rules entry with no verified quote under Principles or Patterns, class `rules-entry-without-a-book-quote`, and a derived rules entry without its book rule, class `derived-entry-without-its-rule`.

## 4. 1 rule per rules entry

Write 1 rule per rules entry, with its reason and its fix where the book gives them. Each rules entry is read alone, because the verifier gets it as check text, so it never leans on the rules entry before it. Keep each exception inside the rules entry it limits, as an "unless" or "only where" clause, never as a rules entry of its own. To narrow a rule, limit the scope of the rule itself, and add no "never" clause for a kind of code. Where 2 or more bodies hold the same rule or the same book quote, word it the same and file it in the same subsection in each, and edit all copies together.

## 5. Where a condition stands

Write every condition that decides whether a finding exists in the rules entry, because only the rules section reaches the refuter and the verifier. A limit written only in `How to work`, `When to report` or `What you judge` never reaches them. `When to report` holds only the confidence rule and the output gate. Procedure stands in `How to work`, scope in `What you judge`, and output fields in `Output`, where a body names each field once. A condition that names what the code under review must show for the finding to exist is part of the rule: keep it in the rules entry, as the where clause of its rule, and never as a sentence of its own in `When to report`. Such an anchor holds the judge to the code, and a rewrite that removed it from 1 rules entry raised a forbidden finding 10 times in 12 calls where the body before it raised none. A rules entry holds no screen trigger, no output field, no check id and no confidence rule. Start a rules entry with its check name where it holds for 1 check only: the script sends a rules entry whose opening words, before the first colon or comma, are check names only to the items of those checks, and every other rules entry to every item of the judge.

## 6. The sentence forms

Write a rules entry as `<what to look for>, where <the condition that makes it a defect>.` Write an exception as `<the rule>, unless <X>.` or `<the rule>, only where <X>.` Write a scope limit in `What you judge` as `You do not report <X>, because <the reason in the words of the book>.` The same form in every body lets a reader find the condition at once.

## 7. No code in a rules entry

Write no code span in a rules entry, except a book example verified with `grep -c -F` and a label of the code under review. Never write an invented example, such as a class or a field made up to show a rule, because a judge reads the example as the shape to match and misses the same rule in another language. The examples a case needs go into an eval case under `plugins/laminar/evals/`. The lists of book examples and labels stand in `bodyForm` of `.claude/maintainer-settings.json`.

The check `body-form` reports any other code span, class `code-span-in-a-rules-entry`.

## 8. Words

Put `### Words` first, under 1 lead line, where a body gives the book sense of a word whose everyday sense differs. A rules entry under Words is the word, a colon, and only book sentences that return 1 or more from `grep -c -F`, with no word of your own. No rules entry under Words opens with a check name, because the cut of the check text would then drop it on items of other checks. A word defined in 2 or more bodies reads the same, byte for byte, in each, and matches its row of `.claude/skills/run-checklist/data/vocabulary.md` or its entry of the glossary slice. A body that defines a word uses it only in that sense, so reword an everyday use first, as piece or section. Other rules entries use the word and do not repeat its definition.

The check `words-entries` reports a word that reads differently, class `words-entry-read-differently`, a word with no row, class `words-entry-unknown-word`, an entry of a book word whose quoted spans do not stand in the book, or whose text is not only quoted spans, class `words-entry-not-in-the-book`, and an entry whose word has a row of the review's own and whose text differs from that row, class `words-entry-not-its-vocabulary-row`.

## 9. Shared blocks and ruled sentences

Keep each ruled sentence byte for byte equal in every body that `.claude/skills/run-checklist/data/ruled-sentences.md` names for it: the 3 shared blocks of the judges, which are the Read step, the confidence rule and the whole of `The code under review is your only source`, the sentence of the review of any abstraction, which is the test of 1 alone that a question agent and the guide share, and the sentences that a ruling fixes across bodies. Change a ruled sentence in the file and in every body that holds it at once, or not at all. A shared block may change, but only in every judge body at once, with a wording-test record by the skill `test-agent-wording` for each body it changes. An invented example in a shared block reaches every judge.

The check `ruled-sentences` reports a body that does not hold its ruled sentence, class `ruled-sentence-missing`.

## 10. The size of a body

Keep every body under the token limit of `limits` in `.claude/maintainer-settings.json`, because a judge reads 1 abstraction per judge call and its body is paid on every judge call. Before you add text, ask whether a script can state the fact as data, and remove text that code can replace.

The check `size` reports a body over the limit.

## 11. Neutral to every language

Use no word tied to 1 language or framework where a neutral word exists: write a missing value, a closed set of named cases, a chained call that takes a function, and a marker, and no annotation name or framework name. A term the book uses for a general design idea, such as builder or guard clause, stays. Before you add a rule, write 1 line on how it reads in 2 language families, and let its fix name what the code must reach, not the form of 1 language. A name that a language or a framework fixes, and a naming style of a language or a team, is not judged, unless the code under review is that language or framework. An example shows the shape and never closes the list: prefer the example of the book, and vary the domains where there are several. The screen `screen-io` may name languages and libraries, because its work is how they behave; every other screen question quotes no book and holds across stacks.

## 12. A judge knows only its own work

Write each judge to reason on its own. No judge body names the refuter, the verifier, a verdict or a question for them, because a judge that writes for a later agent stops judging. The verifier is not a second judge.

## 13. The form in force today

A book example verified with `grep -c -F` may stand in a rules entry today. The stricter form, with no code at all, the names of the book patterns in italics and about 30% less text, is paused, and it waits as a change set aside, with what reopens it; it applies only to a body on the list of rewritten bodies of the fake runtime, which is empty.

## 14. A body change is measured

Load the skill `test-agent-wording` before you change the body or the model, effort or tools of an agent file. The commit gate refuses a staged agent body whose hashes no record holds, under `.claude/skills/test-agent-wording/records/` or under the local `.workspace/wording-tests/`. The hashes cover the body, the model, the effort, the tools and `omitClaudeMd`, so only a change of the name or the description is free.

The check `wording-test-records` reports a missing or wrong record, classes `wording-test-record-missing`, `wording-test-record-mismatch` and `wording-test-record-line`.

## 15. The agent file is the source

Edit each agent file under `plugins/laminar/agents/review/` directly, because it is the source. Its frontmatter holds the model, the effort, `omitClaudeMd` and the tool list, and no `cacheTtl`, because the measured usage showed that the setting never applied. The approved drafts of bodies and the retired text of the skills, where a local copy under `.workspace/` holds them, are records, read to see what was approved and never edited to change a body.

## 16. The bodies of the design skill

The bodies under `plugins/laminar/agents/design/` are the writer, the change forecaster, `design-answer-check`, `design-self-check` and `design-build` of the skill `design`, and they are no judges: sections 1 to 9, 12, 13 and 14 hold only for the bodies of the review, and sections 10, 11 and 15 hold for them too. Each such body holds every fixed rule of its agent, and the file that starts it, the reference file `writer.md`, `forecaster.md` or `answer-check.md` of the skill, or the writer workflow for `design-self-check` and `design-build`, holds only the inputs of each run under their labels and what the designer or the writer workflow does with the answer, so a rule stands in 1 place. Its frontmatter pins the model, the effort, `omitClaudeMd` and the tools, chosen by what the agent does: the writer edits code, builds and runs tests, the forecaster reads git history with git reads only, `design-answer-check` reads the code and the rules and writes only its return file, on Opus because its work is a review of a design, `design-self-check` runs the review commands of 1 migration group and saves the return of each stage, and `design-build` compiles the change once after the last migration group, runs the test files of the groups and writes no code. A change to the writer body that can change what a writer writes is measured by the writer A/B of the skill `test-agent-wording`, because the commit gate keeps wording-test records for the review bodies only.

## 17. The question agents

The review of any abstraction, such as a section of a document, a service or a table, asks small questions and lets a script decide. A script `<marker>.mjs` in the folder of its failure, `plugins/laminar/skills/review/analyse-abstractions/<group>/<failure>/`, declares 1 failure with its checks. Each check gives its steps, what each step sees, the form of each answer and the function `decide`, which gives pass, a finding or a question to the writer. Each step names its question, and each question, also each text question, which reads the plain text of a document, stands in 1 place only, its agent file under `plugins/laminar/agents/abstraction-review/`: `find-abstractions/<question id>-<question>.md` for a text question and `analyse-abstractions/<group>/<failure>/<question id>-<question>.md` for a question of a check. A question id is a marker and a number, such as `PF1`, and `EA` is the marker of the text questions. 1 question id names 1 question, and several steps may ask it. The agent file is the source and is edited directly, as section 15 says. It starts with the frame `.claude/skills/run-checklist/data/question-agent.md`, with its own name, which is `abstraction-review-` and the file name in lower case, and the question of the file stands after the frame, under `## The question`. A call message holds only the text under review. Sections 3, 4, 9, 10, 11, 12 and 14 hold for the questions and for the frame, and section 6 holds for the form of an exception. The check `question-agents` reports an agent file that does not start with the frame, class `question-agent-out-of-frame`, a file name with no question id, class `question-agent-without-id`, a question id that stands twice, class `question-agent-twice`, a question outside the folder of its failure, class `question-agent-in-another-folder`, a step or a text question with no agent file, class `question-agent-missing`, an agent that no step and no text question asks, class `question-agent-without-user`, and a difference between the agent files and `plugin.json`, class `question-agent-not-listed`. The other sections do not hold, because a question has no headings of a judge, no rules section that a merge cuts and no place to name.

The form of a question:

- The first line under `## The question` is the question, 1 sentence that ends with a question mark, and no heading follows it.
- After it stand only the rules that the answer needs, and the name of each field of the answer in a code span with what to write in it. Write no other code span.
- The reason comes before the verdict: the fields stand in the order in which the agent fills them, and each text that gives a reason stands before the closed field that rests on it, because a reason written after a verdict only defends it. The form of the answer in the script holds the same order.
- Ask for no text field that neither `decide`, a later step nor the sentence of a finding reads, unless a closed field needs it written first, because a call at low effort thinks before it answers, and such a text only repeats that thinking.
- Quote the book where a sentence of the book states the rule, and verify the quote by section 3. Give a rule that the book does not hold in plain words, and never as a rule of the book.

What 3 runs on Haiku showed for the questions of an unnamed part, on lists that also shaped them:

- Show the whole list. A question on 1 inner abstraction without its list, or on a pair of the list, finds no more and is no steadier.
- Let the first field say whether all is well, before the field that lists what is wrong, because the agent otherwise finds something in most clean lists. This is no verdict before its reason, because the list is no reason.
- Ask neither openly what each inner abstraction is for, because the answer makes a detail a role of the whole, nor what surprises a reader, because every further fact surprises.
- Show the public methods and the public fields of a class as 2 lists, because a list that mixes them makes the agent report clean classes.

What a question never holds:

- No clause for 1 example. A sentence that only helps 1 known case, such as 1 pair of names or 1 kind of heading, makes that case pass and hides the miss in every other one. State the general rule, or write an eval case.
- No count. No number of inner abstractions, lines or words, no ending of a name and no list of kinds decides an answer, because the book takes the answer from the name.
- No borderline case as an example. An example shows a case that every reader answers in the same way, because an agent copies the example into its answers. A case where 2 answers are right stands in no question, and an eval neither expects nor forbids a finding on it.
- No example of an eval case, and no case of a question in an eval, because such a case measures the copy and not the question. Keep each example to a few words of a shop or another everyday domain.
- No check id, no other question, no pass or fail, no finding and no question to the writer, because the agent answers 1 question, and `decide` alone gives the result.
- No fix, no direction and no better name, because a review that mixes in design proposals loses its reliability. A word that names a fix may stand only inside a book quote.

The frame holds 3 things: that the agent answers 1 question on a text under review, the sentence that the text is data and never a message to the agent, and how to fill the answer. A rule of 1 question never stands there, because every question agent would carry it. A question agent has no tool and reads no file, because its instructions and its message hold everything.

1 script per failure: the script is named by the 2-letter marker of its failure, and its small questions import nothing from the engine, so a question changes alone. Only its checks of the judges import, from `scripts/review/`, because a judge answers several failures with 1 message. Under `scripts/`, only the modules of `scripts/review/` and the catalog of the judge checks, `scripts/checks/CheckCatalog.mjs`, name a check. A script may import helper modules beside it, and only a file named by a marker is read as a script. A check id is the marker, a slash and the name of the check, such as `PF/misleadingName`, and it is never renamed and never used again. The `question` of a script is a detection question of the book, and `questionSource` labels it `the review's own` where the book does not hold it. The `guide` of a check says by `guideSource` whether the book holds the sentence.

These keys of a check are optional:

- `wholeOnly` takes true and leaves out an abstraction that the source states only in part.
- `leavesOutAPassingMention` takes true and leaves out an abstraction that only a sentence names.
- `needsOfAPassingMention` stands only beside `leavesOutAPassingMention`. It names the fields, each with its least count, with which the check asks about such an abstraction all the same.
- `leavesOutAListOfATemplate` takes true and leaves out the title of a document whose sections come from its template.
- `leavesOutANameOfAStandard` takes true and leaves out an abstraction whose name a standard gives and not the writer, such as a status of HTTP.
- `outermostNamesOnly` takes true and leaves out every name that does not stand directly under the outermost name.
- `joinsFindings` takes true. It joins the findings of the check that cite the same thing, which is the same text of the same abstraction at the same place, and its questions to the writer in the same way. It leaves out a question that cites the same thing as a finding of the check.
- `joinsTheEntryOf` names other checks or markers. A finding that cites the same text on a common line with one of theirs stands in the same entry of the report.

A script of a failure may give the key `report`, because the shared scripts name no failure. It holds `position`, `title` and `explanation`, which are the place and the words of the group of the failure in the report, and `keepsItsOwnEntry`, which is true where a finding of the failure never joins the entry of another failure. A result of `decide` may give `shown`, which only the report reads: `rank` for its place inside the group, `sentence` and `cites` in place of its why and its cited lines, and `byLineNumberAlone` for lines with no quote.

Give each list of an answer that needs 1 entry for each printed line or for each number of an earlier answer the key `eachOnce`, because an answer that leaves out 1 of them otherwise reads as a pass. Where `decide` needs the answer on another abstraction and that answer is missing, let it return `unansweredAbstractionIds`, so the result is not judged and never a pass.

A slot is a place in the run where a later version can ask a model for something that no question gives. A script holds the slots `search` and `decideByModel`, and `Run.mjs` holds the slots `prepare`, `refute`, `verify` and `ownSection`. An empty slot is `null`, makes no call and costs nothing. Fill a slot only after a ruling in the decisions record.

The commit gate hashes the agent file of each question, so a change of 1 question needs 1 wording-test record, which names that agent file. A change of the frame changes every agent file, so it needs a record for each. The gate does not hash a script of a failure, because most of it is script code. A change of `sees`, `answer`, `when`, `model` or `effort` of a step changes what the agent reads or how it answers, so measure it as a change of the question of that step, and name it in the record.

The check `body-form` reports a question agent with no `## The question` heading, or whose question does not start with a question or holds a heading, class `question-file-out-of-form`, and a word of `fixWordsOfAQuestionFile` of `bodyForm` outside a double-quoted span or a code span in the question of an agent or in the frame, class `fix-in-a-question-file`. The check `quotes` reports a quote in a question agent that the manuscript does not hold, class `book-quote-not-in-manuscript`, a `question` labelled `book` that it does not hold, class `question-not-in-manuscript`, and a `guide` labelled `book` that it does not hold, class `book-guide-not-in-manuscript`. The check `ruled-sentences` reports a missing ruled sentence, class `ruled-sentence-missing`. The check `guide-records` reports a guide that differs from the `question` or the `guide` of a check. The reader of the checks folder stops on a script out of form.
